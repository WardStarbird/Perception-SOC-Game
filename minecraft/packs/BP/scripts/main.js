// GLASSHOUSE: Signal War for Minecraft Bedrock. Prototype glue between the
// pure rules in sim.js and the world: arena, entities, HUD, and role items.
import { world, system, ItemStack, BlockVolume, EntityDamageCause } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import {
  ARENA_HALF, DIFFICULTIES, ROLES, SERVICES, THREATS,
  applyHit, createMission, drainEvents, getActiveServices, getService, getWaveProgress,
  recordKill, regenAmount, suggestSupportTarget, tickMission, usePulse, useRepair, useShield,
} from './sim.js';
import { BLOCKS } from './blocks.js';

const NS = 'glasshouse';
const STEP_TICKS = 4;
const STEP_SECONDS = STEP_TICKS / 20;
const ARENA_PROPERTY = 'gh:arena';
const WALL_HEIGHT = 4;
const CLEAR_HEIGHT = 7;
const ROLE_ITEMS = { [`${NS}:pulse`]: 'red', [`${NS}:shield`]: 'blue', [`${NS}:repair`]: 'green' };
/** @type {[string, number][]} */
const KIT = [[`${NS}:pulse`, 1], [`${NS}:shield`, 1], [`${NS}:repair`, 1], ['minecraft:iron_sword', 1], ['minecraft:bow', 1], ['minecraft:arrow', 64]];
const THREAT_TYPES = Object.fromEntries(Object.keys(THREATS).map((type) => [`${NS}:${type}`, type]));
const SERVICE_TYPES = Object.fromEntries(SERVICES.map(({ id }) => [`${NS}:${id}`, id]));

/** @type {ReturnType<typeof createMission> | null} */
let mission = null;
/** Service id -> entity id of its hit target. @type {Record<string, string>} */
let serviceEntities = {};
let stepCount = 0;
/** The wave whose service pods are currently lit. */
let podsWave = 0;
/** Threat entity id -> mission time it was last hit (or spawned). Drives regeneration. */
const lastHit = new Map();
/** Threat entity id -> spawn order, so the self-test can fight the oldest first. */
const bornOrder = new Map();
/** Self-test only: a scripted stand-in for one defending player. */
let autoDefend = false;
/** Set by /scriptevent glasshouse:selftest. Logs mission state to the content log. */
let selfTest = false;

function log(text) {
  if (selfTest) console.warn(`[glasshouse] ${text}`);
}

// ---------------------------------------------------------------- arena

/** @returns {{ x: number, y: number, z: number, dim: string } | null} */
function getArena() {
  const saved = world.getDynamicProperty(ARENA_PROPERTY);
  if (typeof saved !== 'string') return null;
  try { return JSON.parse(saved); } catch { return null; }
}

function arenaDimension() {
  const arena = getArena();
  return arena ? world.getDimension(arena.dim) : null;
}

/** Arena-local block offset to a world position. */
function at(arena, x, y, z) {
  return { x: arena.x + x, y: arena.y + y, z: arena.z + z };
}

function fill(dimension, arena, from, to, block) {
  dimension.fillBlocks(new BlockVolume(at(arena, ...from), at(arena, ...to)), block);
}

/** Draws a service pod: coloured with glass pillars when live, grey and bare while dormant. */
function buildPod(dimension, arena, service, live) {
  fill(dimension, arena, [service.x - 2, 0, service.z - 2], [service.x + 2, 0, service.z + 2], live ? BLOCKS.pads[service.id] : BLOCKS.dormant);
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    fill(dimension, arena, [service.x + dx, 1, service.z + dz], [service.x + dx, 3, service.z + dz], live ? BLOCKS.pillars[service.id] : BLOCKS.air);
  }
}

/** Builds the command floor around the player, who ends up at the start point. */
function buildArena(player) {
  return buildArenaAt(player.dimension, player.location, (text) => player.sendMessage(text));
}

/** @param {(text: string) => void} notify */
function buildArenaAt(dimension, here, notify) {
  // The original game starts Kadji at (4.5, 15), south of the Core.
  const arena = { x: Math.floor(here.x) - 4, y: Math.floor(here.y) - 1, z: Math.floor(here.z) - 15, dim: dimension.id };
  const h = ARENA_HALF;
  try {
    for (let y = 1; y <= CLEAR_HEIGHT; y++) fill(dimension, arena, [-h, y, -h], [h, y, h], BLOCKS.air);
    fill(dimension, arena, [-h, 0, -h], [h, 0, h], BLOCKS.floor);
    for (const [from, to] of [[[-h, 1, -h], [h, WALL_HEIGHT, -h]], [[-h, 1, h], [h, WALL_HEIGHT, h]],
      [[-h, 1, -h], [-h, WALL_HEIGHT, h]], [[h, 1, -h], [h, WALL_HEIGHT, h]]]) fill(dimension, arena, from, to, BLOCKS.wall);
    for (let x = -18; x <= 18; x += 6) {
      for (let z = -18; z <= 18; z += 6) fill(dimension, arena, [x, 0, z], [x, 0, z], BLOCKS.light);
    }
    for (const service of SERVICES) buildPod(dimension, arena, service, service.activeWave <= 1);
  } catch (error) {
    notify(`§cCould not build the arena here: ${error}. Try flat, open ground away from the world edge.`);
    return false;
  }
  resetMission(dimension);
  world.setDynamicProperty(ARENA_PROPERTY, JSON.stringify(arena));
  notify('§bGLASSHOUSE command floor built. Use the Playbook again to start a session.');
  return true;
}

// ---------------------------------------------------------------- mission

function removeFamily(dimension, family) {
  for (const entity of dimension.getEntities({ families: [family] })) entity.remove();
}

function resetMission(dimension = arenaDimension()) {
  mission = null;
  serviceEntities = {};
  lastHit.clear();
  bornOrder.clear();
  if (!dimension) return;
  removeFamily(dimension, 'gh_threat');
  removeFamily(dimension, 'gh_server');
}

function serviceLabel(service) {
  if (!mission) return service.name;
  const shield = mission.shields[service.id];
  const barrier = shield.time > 0 && shield.strength > 0 ? ` §b+${Math.ceil(shield.strength)}` : '';
  return `${service.color}${service.name} §f${Math.ceil(mission.integrity[service.id])}%${barrier}`;
}

function spawnService(dimension, arena, service) {
  const entity = dimension.spawnEntity(`${NS}:${service.id}`, at(arena, service.x + 0.5, 1, service.z + 0.5));
  entity.nameTag = serviceLabel(service);
  serviceEntities[service.id] = entity.id;
  return entity;
}

function giveKit(player) {
  const container = player.getComponent('minecraft:inventory')?.container;
  if (!container) return;
  const held = new Set();
  for (let slot = 0; slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item) held.add(item.typeId);
  }
  for (const [typeId, amount] of KIT) {
    if (!held.has(typeId)) container.addItem(new ItemStack(typeId, amount));
  }
}

function givePlaybook(player) {
  const container = player.getComponent('minecraft:inventory')?.container;
  if (!container) return;
  for (let slot = 0; slot < container.size; slot++) {
    if (container.getItem(slot)?.typeId === `${NS}:playbook`) return;
  }
  container.addItem(new ItemStack(`${NS}:playbook`, 1));
}

function title(text, subtitle = '') {
  for (const player of world.getPlayers()) {
    player.onScreenDisplay.setTitle(text, { subtitle, fadeInDuration: 5, stayDuration: 50, fadeOutDuration: 15 });
  }
}

/** @param {(text: string) => void} notify */
function startMission(notify, difficulty) {
  const arena = getArena();
  const dimension = arenaDimension();
  if (!arena || !dimension) {
    notify('§eBuild the arena first: use the Playbook and choose "Build arena here".');
    return false;
  }
  resetMission(dimension);
  mission = createMission(difficulty);
  try {
    // Back to the wave 1 floor: Data Vault and Recovery go dormant again on a replay.
    for (const service of SERVICES) buildPod(dimension, arena, service, service.activeWave <= 1);
    podsWave = 1;
    for (const service of getActiveServices(mission)) spawnService(dimension, arena, service);
  } catch (error) {
    mission = null;
    notify(`§cCould not start: ${error}. Stand inside the arena and try again.`);
    return false;
  }
  for (const each of world.getPlayers()) giveKit(each);
  world.sendMessage(`§bPROTECT AGAINST A THREAT // ${DIFFICULTIES[difficulty].name}. Keep Caldova online.`);
  return true;
}

function nearestService(arena, location) {
  if (!mission) return null;
  let best = null;
  let bestDistance = Infinity;
  for (const service of getActiveServices(mission)) {
    const distance = Math.hypot(arena.x + service.x + 0.5 - location.x, arena.z + service.z + 0.5 - location.z);
    if (distance < bestDistance) { best = service; bestDistance = distance; }
  }
  return best ? { service: best, distance: bestDistance } : null;
}

/** Pressure per service, with the original weights: 30 attacking, 12 approaching. */
function pressureMap(arena, threats) {
  /** @type {Record<string, number>} */
  const pressure = {};
  for (const threat of threats) {
    const type = THREAT_TYPES[threat.typeId];
    if (!type) continue;
    const preferred = THREATS[type].targetAsset;
    const nearest = nearestService(arena, threat.location);
    if (!nearest) continue;
    const service = preferred ? getService(preferred) : nearest.service;
    const distance = Math.hypot(arena.x + service.x + 0.5 - threat.location.x, arena.z + service.z + 0.5 - threat.location.z);
    pressure[service.id] = (pressure[service.id] ?? 0) + (distance <= 10 ? 30 : 12);
  }
  return pressure;
}

function cooldownText(seconds) {
  return seconds > 0 ? `${Math.ceil(seconds)}s` : 'ready';
}

function updateHud(threatCount) {
  if (!mission) return;
  const progress = getWaveProgress(mission, threatCount);
  const services = getActiveServices(mission).map((service) => {
    const shield = mission.shields[service.id];
    const barrier = shield.time > 0 && shield.strength > 0 ? `§b+${Math.ceil(shield.strength)}` : '';
    return `${service.color}${service.marker} ${service.shortName} §f${Math.ceil(mission.integrity[service.id])}${barrier}`;
  }).join('  §8|  ');
  const text = [
    services,
    mission.nextWave > 0
      ? `§7Wave ${mission.wave} clear  §eNext wave in ${Math.ceil(mission.nextWave)}s`
      : `§7Wave ${mission.wave}  §c${progress.active} active  §e${progress.incoming} incoming  §a${progress.cleared} contained`,
    `§cPulse ${cooldownText(mission.cooldowns.red)}  §9Shield ${cooldownText(mission.cooldowns.blue)}  §aRepair ${cooldownText(mission.cooldowns.green)}`,
  ].join('\n');
  for (const player of world.getPlayers()) player.onScreenDisplay.setActionBar(text);
}

function particle(dimension, name, location) {
  try { dimension.spawnParticle(name, location); } catch { /* unloaded or unknown: cosmetic only */ }
}

function refreshServices(dimension, arena) {
  if (!mission) return;
  for (const service of getActiveServices(mission)) {
    let entity = serviceEntities[service.id] ? world.getEntity(serviceEntities[service.id]) : undefined;
    if (!entity?.isValid) {
      try { entity = spawnService(dimension, arena, service); } catch { continue; }
    }
    entity.nameTag = serviceLabel(service);
    const shield = mission.shields[service.id];
    if (shield.time > 0 && shield.strength > 0) {
      for (let i = 0; i < 6; i++) {
        const angle = mission.time * 2 + i * Math.PI / 3;
        particle(dimension, 'minecraft:endrod', at(arena, service.x + 0.5 + Math.cos(angle) * 1.6, 2, service.z + 0.5 + Math.sin(angle) * 1.6));
      }
    }
  }
}

function finishMission(dimension) {
  if (!mission) return;
  const stats = mission.stats;
  const won = mission.status === 'won';
  log(`finished: ${mission.status} lost=${mission.lostService ?? '-'} time=${Math.round(mission.time)}s kills=${mission.kills} score=${mission.score} stats=${JSON.stringify(stats)}`);
  if (won) title('§aFLOOR SECURED', `§fCaldova stayed online. Score ${mission.score}`);
  else title('§cA SERVICE WENT DARK', `§f${getService(mission.lostService ?? 'core').name}`);
  world.sendMessage([
    won ? '§a== RESPONSE REPORT: FLOOR SECURED ==' : '§c== RESPONSE REPORT: MISSION LOST ==',
    `§7Time §f${Math.round(mission.time)}s  §7Contained §f${mission.kills}  §7Score §f${mission.score}`,
    `§9Blue absorbed §f${Math.round(stats.shielded)}  §aGreen restored §f${Math.round(stats.repaired)}  §cDamage taken §f${Math.round(stats.damageTaken)}`,
    `§7Techniques seen: §f${stats.ttps.join(', ') || 'none'}`,
    '§7Use the Playbook to run it again.',
  ].join('\n'));
  if (!won) removeFamily(dimension, 'gh_threat');
  mission = null;
}

function step() {
  stepCount += 1;
  if (!mission) return;
  const arena = getArena();
  const dimension = arenaDimension();
  if (!arena || !dimension) return;
  const threats = dimension.getEntities({ families: ['gh_threat'] });
  let alive = threats.length;
  for (const spawn of tickMission(mission, STEP_SECONDS, alive)) {
    try {
      const entity = dimension.spawnEntity(`${NS}:${spawn.type}`, at(arena, spawn.x + 0.5, 1, spawn.z + 0.5));
      entity.nameTag = `§c${THREATS[spawn.type].name} §7${THREATS[spawn.type].ttp}`;
      alive += 1;
      lastHit.set(entity.id, mission.time);
      bornOrder.set(entity.id, mission.nextId);
      log(`spawned ${spawn.type} at ${spawn.x},${spawn.z}`);
    } catch (error) {
      log(`spawn of ${spawn.type} failed: ${error}`);
      // Arena not loaded (nobody nearby): put the threat back and wait.
      mission.spawnQueue.unshift(spawn.type);
      mission.spawnedThisWave -= 1;
    }
  }
  for (const line of drainEvents(mission)) {
    if (line.startsWith('WAVE ')) title(`§b${line.split(' // ')[0]}`, `§f${line.split(' // ')[1] ?? ''}`);
    else world.sendMessage(`§b${line}`);
  }
  if (mission.status !== 'running') { finishMission(dimension); return; }
  if (mission.wave !== podsWave) {
    // A new wave brings its service online: light the pod and place the target.
    for (const service of SERVICES) {
      if (service.activeWave !== mission.wave) continue;
      try { buildPod(dimension, arena, service, true); } catch { /* unloaded: the entity still spawns below once it loads */ }
      world.sendMessage(`§e${service.name} IS ONLINE. PROTECT IT.`);
      log(`${service.id} activated for wave ${mission.wave}`);
    }
    podsWave = mission.wave;
    refreshServices(dimension, arena);
  }
  for (const threat of threats) {
    if (!threat.isValid) continue;
    const type = THREAT_TYPES[threat.typeId];
    const amount = regenAmount(type, mission.time - (lastHit.get(threat.id) ?? mission.time), STEP_SECONDS);
    const health = amount > 0 ? threat.getComponent('minecraft:health') : undefined;
    if (health && health.currentValue > 0 && health.currentValue < health.effectiveMax) {
      health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
    }
  }
  if (autoDefend) autoDefendStep(dimension, arena, threats);
  if (stepCount % 5 === 0) {
    refreshServices(dimension, arena);
    updateHud(alive);
  }
  if (selfTest && stepCount % 25 === 0) {
    const where = threats.filter((threat) => threat.isValid).map((threat) => `${THREAT_TYPES[threat.typeId]}:${Math.round(threat.getComponent('minecraft:health')?.currentValue ?? 0)}hp@${Math.round(threat.location.x - arena.x)},${Math.round(threat.location.z - arena.z)}`).join(' ');
    log(`t=${Math.round(mission.time)}s wave=${mission.wave} next=${Math.ceil(mission.nextWave)} integrity=${JSON.stringify(mission.integrity)} alive=${alive} queue=${mission.spawnQueue.length} ${where}`);
  }
}

// ---------------------------------------------------------------- abilities

/**
 * Breach Pulse on one threat. It ignores armour: an armoured threat that would
 * survive loses the health directly; anything else takes enough damage to
 * land the full amount after its armour.
 */
function pulseThreat(threat, player) {
  const type = THREAT_TYPES[threat.typeId];
  const armor = THREATS[type]?.armor ?? 0;
  const health = threat.getComponent('minecraft:health');
  if (armor > 0 && health && health.currentValue > ROLES.red.pulseDamage) {
    health.setCurrentValue(health.currentValue - ROLES.red.pulseDamage);
    if (mission) lastHit.set(threat.id, mission.time);
    return;
  }
  threat.applyDamage(ROLES.red.pulseDamage / (1 - armor), { cause: EntityDamageCause.entityAttack, damagingEntity: player });
}

function startCooldown(category, seconds) {
  for (const player of world.getPlayers()) player.startItemCooldown(category, Math.round(seconds * 20));
}

/** The service the player is looking at, else the one that needs help most. */
function chooseService(player, role, arena, dimension) {
  if (!mission) return null;
  for (const hit of player.getEntitiesFromViewDirection({ maxDistance: 64, families: ['gh_server'] })) {
    const id = SERVICE_TYPES[hit.entity.typeId];
    if (id) return id;
  }
  return suggestSupportTarget(mission, role, pressureMap(arena, dimension.getEntities({ families: ['gh_threat'] })));
}

function useRoleItem(player, role) {
  const arena = getArena();
  const dimension = arenaDimension();
  if (!mission || mission.status !== 'running' || !arena || !dimension) {
    player.sendMessage('§7No session is running. Use the Playbook to start one.');
    return;
  }
  if (mission.cooldowns[role] > 0) {
    player.onScreenDisplay.setActionBar(`§7${ROLES[role].ability} recharging: ${Math.ceil(mission.cooldowns[role])}s`);
    return;
  }
  if (role === 'red') {
    if (!usePulse(mission)) return;
    const centre = player.location;
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12;
      particle(dimension, 'minecraft:endrod', { x: centre.x + Math.cos(angle) * 4, y: centre.y + 1, z: centre.z + Math.sin(angle) * 4 });
    }
    dimension.playSound('random.explode', centre, { volume: 0.6, pitch: 1.4 });
    for (const threat of dimension.getEntities({ families: ['gh_threat'], location: centre, maxDistance: ROLES.red.pulseRadius })) {
      particle(dimension, 'minecraft:large_explosion', threat.location);
      pulseThreat(threat, player);
    }
    startCooldown('gh_pulse', ROLES.red.cooldown);
    world.sendMessage('§cBREACH PULSE // NEARBY THREATS HIT');
    return;
  }
  const id = chooseService(player, role, arena, dimension);
  if (!id) return;
  const service = getService(id);
  const spot = at(arena, service.x + 0.5, 2, service.z + 0.5);
  if (role === 'blue' && useShield(mission, id)) {
    dimension.playSound('beacon.activate', spot, { volume: 1 });
    startCooldown('gh_shield', ROLES.blue.cooldown);
    world.sendMessage(`§9AEGIS FIELD // ${service.name}`);
  } else if (role === 'green' && useRepair(mission, id)) {
    for (let i = 0; i < 8; i++) particle(dimension, 'minecraft:villager_happy', { x: spot.x + Math.cos(i) * 1.2, y: spot.y + (i % 3) * 0.5, z: spot.z + Math.sin(i) * 1.2 });
    dimension.playSound('random.levelup', spot, { volume: 0.7 });
    startCooldown('gh_repair', ROLES.green.cooldown);
    world.sendMessage(`§aRESTORE PROTOCOL // ${service.name}`);
  }
  refreshServices(dimension, arena);
}

// ---------------------------------------------------------------- menu

const DIFFICULTY_IDS = Object.keys(DIFFICULTIES);

function openPlaybook(player) {
  const form = new ActionFormData()
    .title('GLASSHOUSE // PLAYBOOK')
    .body([
      'You are Kadji Bell, CISO of Caldova. Three waves. Keep every live service online: Identity, the Public App and the Perception Core, then the Data Vault from wave 2 and the Recovery Server from wave 3.',
      '',
      'Breach Pulse (red): hits every threat within 14 blocks and ignores armour.',
      'Aegis Field (blue): shields the service you look at, or the one under most pressure.',
      'Restore Protocol (green): repairs the service you look at, or the most damaged one.',
    ].join('\n'))
    .button('Build arena here\n§849 x 49 blocks around you')
    .button('Protect against a threat\n§8Easy')
    .button('Protect against a threat\n§8Normal')
    .button('Protect against a threat\n§8Hard')
    .button('Stop and clear the floor');
  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;
    if (response.selection === 0) buildArena(player);
    else if (response.selection === 4) { resetMission(); player.sendMessage('§7Session stopped. Floor cleared.'); }
    else startMission((text) => player.sendMessage(text), DIFFICULTY_IDS[response.selection - 1]);
  }).catch(() => { /* the player was busy with another screen */ });
}

// ---------------------------------------------------------------- events

world.afterEvents.itemUse.subscribe((event) => {
  const typeId = event.itemStack.typeId;
  if (typeId === `${NS}:playbook`) openPlaybook(event.source);
  else if (ROLE_ITEMS[typeId]) useRoleItem(event.source, ROLE_ITEMS[typeId]);
});

world.afterEvents.entityHurt.subscribe((event) => {
  const id = SERVICE_TYPES[event.hurtEntity.typeId];
  if (!id) return;
  // The script owns integrity; the engine's health pool is only a hit detector.
  event.hurtEntity.getComponent('minecraft:health')?.resetToMaxValue();
  if (!mission || mission.status !== 'running') return;
  const attacker = event.damageSource.damagingEntity;
  let type = attacker ? THREAT_TYPES[attacker.typeId] : undefined;
  // An arrow that reports no shooter can only have come from an archer.
  if (!type && !attacker && event.damageSource.cause === EntityDamageCause.projectile) type = id === 'identity' ? 'sprayer' : 'scout';
  if (!type) { log(`ignored hit on ${id}: attacker=${attacker?.typeId ?? 'none'}, cause=${event.damageSource.cause}`); return; }
  const result = applyHit(mission, id, type);
  log(`hit ${id} by ${type} (attacker=${attacker?.typeId ?? 'none'}, cause=${event.damageSource.cause}) dealt=${result.dealt} absorbed=${result.absorbed} integrity=${mission.integrity[id]}`);
  if (result.absorbed > 0) particle(event.hurtEntity.dimension, 'minecraft:endrod', { ...event.hurtEntity.location, y: event.hurtEntity.location.y + 1.5 });
}, { entityTypes: Object.keys(SERVICE_TYPES) });

// Regenerating threats (the Web Shell Anchor) stop healing for a moment when hit.
world.afterEvents.entityHurt.subscribe((event) => {
  if (!mission) return;
  lastHit.set(event.hurtEntity.id, mission.time);
  log(`${THREAT_TYPES[event.hurtEntity.typeId]} took ${event.damage} (cause=${event.damageSource.cause}), health=${event.hurtEntity.getComponent('minecraft:health')?.currentValue}`);
}, { entityTypes: Object.keys(THREAT_TYPES).filter((typeId) => THREATS[THREAT_TYPES[typeId]].regenPerSecond) });

world.afterEvents.entityDie.subscribe((event) => {
  const type = THREAT_TYPES[event.deadEntity.typeId];
  if (!type || !mission || mission.status !== 'running') return;
  lastHit.delete(event.deadEntity.id);
  bornOrder.delete(event.deadEntity.id);
  const score = recordKill(mission, type);
  log(`${type} died (cause=${event.damageSource.cause}) score+${score}`);
  world.sendMessage(`§a${THREATS[type].name} NEUTRALIZED +${score}`);
}, { entityTypes: Object.keys(THREAT_TYPES) });

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  givePlaybook(event.player);
  event.player.sendMessage('§bGLASSHOUSE: use the §ePlaybook§b in your inventory to build the arena and start.');
});

// Fallbacks for testing: /scriptevent glasshouse:build | start <easy|normal|hard> | reset | kit
system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id === `${NS}:selftest`) { runSelfTest(event.message); return; }
  if (event.id === `${NS}:pulse`) { selfTestPulse(); return; }
  if (event.id === `${NS}:shelltest`) { selfTestShell(); return; }
  const player = event.sourceEntity?.typeId === 'minecraft:player' ? world.getPlayers().find((each) => each.id === event.sourceEntity?.id) : undefined;
  if (!player) return;
  if (event.id === `${NS}:build`) buildArena(player);
  else if (event.id === `${NS}:start`) startMission((text) => player.sendMessage(text), Object.hasOwn(DIFFICULTIES, event.message) ? event.message : 'normal');
  else if (event.id === `${NS}:reset`) resetMission();
  else if (event.id === `${NS}:kit`) { givePlaybook(player); giveKit(player); }
}, { namespaces: [NS] });

/**
 * /scriptevent glasshouse:selftest <x> <y> <z> [difficulty] [auto]
 * Builds the arena at a position (the chunks must be loaded, e.g. by a ticking
 * area), starts a session, and logs progress. Needs no player. With "auto", a
 * scripted defender fights so that every wave can be reached.
 */
function runSelfTest(message) {
  selfTest = true;
  const [x, y, z, difficulty, mode] = message.trim().split(/\s+/);
  autoDefend = mode === 'auto';
  const here = { x: Number(x), y: Number(y), z: Number(z) };
  if (![here.x, here.y, here.z].every(Number.isFinite)) { log('usage: glasshouse:selftest <x> <y> <z> [easy|normal|hard]'); return; }
  const dimension = world.getDimension('minecraft:overworld');
  const say = (text) => log(text.replace(/§./g, ''));
  if (!buildArenaAt(dimension, here, say)) return;
  const arena = getArena();
  log(`arena origin ${arena?.x},${arena?.y},${arena?.z}; floor=${dimension.getBlock(at(arena, 0, 0, 0))?.typeId} wall=${dimension.getBlock(at(arena, ARENA_HALF, 1, 0))?.typeId} pad=${dimension.getBlock(at(arena, -8, 0, -7))?.typeId}`);
  if (startMission(say, Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : 'normal')) {
    log(`session started; services=${Object.keys(serviceEntities).join(',')}`);
  }
}

/** /scriptevent glasshouse:pulse: fires the three abilities with no player, for the self-test. */
function selfTestPulse() {
  const arena = getArena();
  const dimension = arenaDimension();
  if (!mission || !arena || !dimension) { log('no session'); return; }
  const threats = dimension.getEntities({ families: ['gh_threat'] });
  const blue = suggestSupportTarget(mission, 'blue', pressureMap(arena, threats));
  const green = suggestSupportTarget(mission, 'green', pressureMap(arena, threats));
  log(`shield ${blue}: ${useShield(mission, blue)}; repair ${green}: ${useRepair(mission, green)}; pulse: ${usePulse(mission)}`);
  for (const threat of threats) pulseThreat(threat, undefined);
}

/** /scriptevent glasshouse:shelltest: adds a wounded Web Shell Anchor to the running self-test, to watch it regenerate. */
function selfTestShell() {
  const arena = getArena();
  const dimension = arenaDimension();
  if (!mission || !arena || !dimension) { log('no session'); return; }
  const shell = dimension.spawnEntity(`${NS}:shell`, at(arena, 0.5, 1, 20.5));
  shell.nameTag = `§c${THREATS.shell.name} §7${THREATS.shell.ttp}`;
  lastHit.set(shell.id, mission.time);
  shell.applyDamage(20, { cause: EntityDamageCause.entityAttack });
  log(`shell test: spawned and hit for 20 before armour, health=${shell.getComponent('minecraft:health')?.currentValue}`);
}

/**
 * Self-test stand-in for one player: about ten sword damage a second on the
 * oldest threat, Shield and Repair when useful, Pulse on a crowd. It has no
 * travel time, so it is a wiring check and not a balance measurement.
 */
function autoDefendStep(dimension, arena, threats) {
  if (!mission || stepCount % 3 !== 0) return;
  const living = threats.filter((threat) => threat.isValid).sort((a, b) => (bornOrder.get(a.id) ?? 0) - (bornOrder.get(b.id) ?? 0));
  if (living[0]) living[0].applyDamage(6, { cause: EntityDamageCause.entityAttack });
  const pressure = pressureMap(arena, living);
  if (mission.cooldowns.blue <= 0 && living.length) {
    const id = suggestSupportTarget(mission, 'blue', pressure);
    if (useShield(mission, id)) log(`auto shield ${id}`);
  }
  const weakest = getActiveServices(mission).reduce((low, service) => (mission.integrity[service.id] < mission.integrity[low.id] ? service : low));
  if (mission.cooldowns.green <= 0 && mission.integrity[weakest.id] <= 60 && useRepair(mission, weakest.id)) log(`auto repair ${weakest.id}`);
  if (mission.cooldowns.red <= 0 && living.length >= 3 && usePulse(mission)) {
    log(`auto pulse on ${living.length}`);
    for (const threat of living) pulseThreat(threat, undefined);
  }
}

system.runInterval(step, STEP_TICKS);
