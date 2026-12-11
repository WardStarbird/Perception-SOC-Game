export const ARENA_SIZE = 23;
export const CORE_RADIUS = 2.6;
export const CORE_DEFINITION = { id: 'core', name: 'PERCEPTION CORE', shortName: 'Core', marker: 'P', color: '#f3eee1', x: 0, z: 0, height: 3.2, radius: CORE_RADIUS };
export const FINAL_WAVE = 3;
export const SWARM_AGENT_COUNT = 24;
export const SWARM_DURATION = 8;
export const SWARM_COOLDOWN = 30;
export const MAX_BARRIER = 100;
export const PLAYBOOK_TEAM_SIZE = 4;
export const DIFFICULTIES = {
  guided: { name: 'Easy', waveSizes: [4, 6, 5], spawnInterval: 7, maxHostiles: 4, damage: 0.3, speed: 0.7, windup: 2.8, intermission: 10, bossHealth: 700, opening: 2 },
  normal: { name: 'Normal', waveSizes: [6, 9, 7], spawnInterval: 5, maxHostiles: 5, damage: 0.5, speed: 0.85, windup: 2, intermission: 8, bossHealth: 900, opening: 2 },
  challenge: { name: 'Hard', waveSizes: [8, 12, 10], spawnInterval: 2.5, maxHostiles: 8, damage: 1, speed: 1, windup: 1.1, intermission: 6, bossHealth: 1100, opening: 2 },
};
export const TRAINING_GOAL = { x: 4.5, z: 10 };
export const TRAINING_STEPS = [
  { title: 'Your move, Kadji.', text: 'Click the floor beacon to move.' },
  { title: 'Mark the scout.', text: 'Click the target. Red moves and fires.' },
  { title: 'Identity is next.', text: 'Click Shield to protect Identity.' },
  { title: 'Green can fix that.', text: 'Click Repair to restore the public app.' },
  { title: 'Call in your swarm.', text: 'Click Swarm, or press 1.' },
  { title: 'Take a breath.', text: 'Click Pause.' },
  { title: "You're ready.", text: 'Deploy the playbook. Keep Caldova online.' },
];
export const OBSTACLES = [
  { x: -8, z: -7, width: 3, depth: 4, height: 2.6 },
  { x: 8, z: -7, width: 3, depth: 4, height: 2.6 },
  { x: -8, z: 7, width: 3, depth: 4, height: 2.6 },
  { x: 8, z: 7, width: 3, depth: 4, height: 2.6 },
  { x: -15, z: 0, width: 2, depth: 5, height: 2.4 },
  { x: 15, z: 0, width: 2, depth: 5, height: 2.4 },
];
export const ASSET_DEFINITIONS = [
  { id: 'identity', name: 'IDENTITY GATEWAY', shortName: 'Identity', marker: '1', color: '#ffcc7b', activeWave: 1, ...OBSTACLES[0], radius: 2.5 },
  { id: 'app', name: 'PUBLIC APP CLUSTER', shortName: 'Public app', marker: '2', color: '#e68be9', activeWave: 1, ...OBSTACLES[1], radius: 2.5 },
  { id: 'data', name: 'DATA VAULT', shortName: 'Data vault', marker: '3', color: '#a99bff', activeWave: 2, ...OBSTACLES[2], radius: 2.5 },
  { id: 'backup', name: 'RECOVERY SERVER', shortName: 'Recovery', marker: '4', color: '#40d9d2', activeWave: 3, ...OBSTACLES[3], radius: 2.5 },
];

export const ROLES = {
  red: { name: 'RED', ability: 'BREACH PULSE', color: '#ff887d', damage: 29, cooldown: 14, description: 'Breach Pulse / High-output carbine. Erase nearby threats with a radial burst.' },
  blue: { name: 'BLUE', ability: 'AEGIS FIELD', color: '#6491ff', damage: 24, cooldown: 16, description: 'Shield one chosen destination for eight seconds.' },
  green: { name: 'GREEN', ability: 'RESTORE PROTOCOL', color: '#b6f34a', damage: 25, cooldown: 18, description: 'Restore up to 40 integrity to one chosen asset.' },
};

export const THREATS = {
  ttp: { name: 'ARTEX SCOUT', ttp: 'T1595', technique: 'Active Scanning', difficulty: 'LOW', behavior: 'Stand-off reconnaissance', health: 58, speed: 2.5, damage: 7, interval: 1, range: 7, score: 120, radius: 0.7, color: 0xf04c9f },
  ioc: { name: 'CREDENTIAL SPRAYER', ttp: 'T1110.003', technique: 'Password Spraying', difficulty: 'ELEVATED', behavior: 'Three-hit bursts / targets identity', health: 88, speed: 1.65, damage: 10, interval: 2, range: 9, targetAsset: 'identity', score: 180, radius: 0.8, color: 0xffb76b },
  swarm: { name: 'ARTEX EXPLOITER', ttp: 'T1190', technique: 'Exploit Public-Facing Application', difficulty: 'HIGH', behavior: 'Fast assault / 20% shield penetration', health: 45, speed: 4.1, damage: 6, interval: 0.8, range: 0, penetration: 0.2, targetAsset: 'app', score: 120, radius: 0.5, color: 0xce7dff },
  shell: { name: 'WEB SHELL ANCHOR', ttp: 'T1505.003', technique: 'Web Shell', difficulty: 'SEVERE', behavior: '40% armor / regenerates when unpressured', health: 170, speed: 1, damage: 9, interval: 1.4, range: 11, armor: 0.4, targetAsset: 'app', score: 420, radius: 0.9, color: 0xf06c98 },
  boss: { name: 'ONYX SLEET PROXY', ttp: 'T1566.001', technique: 'Spearphishing Attachment', actor: 'G0138', difficulty: 'CRITICAL', behavior: 'Separate-chamber duel / Core pressure and enrage', health: 900, speed: 1.25, damage: 16, interval: 1.2, range: 0, score: 2500, radius: 1.5, color: 0x9a8dff },
};
export const WAVE_NAMES = ['ARTEX RECONNAISSANCE', 'CONTAIN THE ATTACK CHAIN', 'SECURE THE FLOOR'];

export function wavePlan(wave, difficulty = 'normal') {
  if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new RangeError(`Unknown difficulty: ${difficulty}`);
  const plans = [
    ['ioc', 'swarm', 'ttp', 'ioc', 'swarm', 'ttp', 'ioc', 'swarm'],
    ['swarm', 'ioc', 'shell', 'ttp', 'swarm', 'ttp', 'swarm', 'ioc', 'ttp', 'shell', 'swarm', 'ioc'],
    ['swarm', 'shell', 'ioc', 'swarm', 'ioc', 'swarm', 'ttp', 'shell', 'ioc', 'ttp'],
  ];
  if (!plans[wave - 1]) return [];
  const count = DIFFICULTIES[difficulty].waveSizes[wave - 1];
  return plans[wave - 1].slice(0, count);
}

export function getWaveProgress(game) {
  return {
    total: game.spawnedThisWave + game.spawnQueue.length,
    cleared: game.spawnedThisWave - game.enemies.length,
    active: game.enemies.length,
    incoming: game.spawnQueue.length,
    remaining: game.enemies.length + game.spawnQueue.length,
  };
}

export function createGame(role = 'red') {
  return {
    status: 'ready', mode: 'mission', chamber: 'datacenter', difficulty: 'normal', role, wave: 0, score: 0, kills: 0, core: 100,
    shotsFired: 0,
    assets: ASSET_DEFINITIONS.map((asset) => ({ ...asset, health: 100 })),
    heat: 0, overheated: false, fireCooldown: 0, abilityCooldowns: { red: 0, blue: 0, green: 0 },
    shields: Object.fromEntries([CORE_DEFINITION, ...ASSET_DEFINITIONS].map(({ id }) => [id, { strength: 0, time: 0 }])),
    teamOrders: { blue: { targetId: null, time: 0 }, green: { targetId: null, time: 0 } },
    adversary: { targetId: null, revision: 0, changedAt: 0, reason: 'find-opening' },
    allies: [], swarmRemaining: 0, swarmCooldown: 0,
    swarmActions: [], threatActions: [], playerShots: [], shieldEvents: [], damageEvents: [], nextAllyId: 1,
    movePath: [], moveTarget: null, selectedEnemyId: null, selectedAssetId: null, focusTargetId: null, chaseTargetId: null,
    pathTimer: 0, autoAttack: false, spawnedThisWave: 0,
    trainingStep: 0, trainingCombatPhase: 'mark', trainingPulseUsed: false, trainingSwarmUsed: false,
    trainingPauseSeen: false, trainingInspected: false, trainingVolleyTimer: 4,
    stats: { playerKills: 0, teamKills: 0, swarmKills: 0, shielded: 0, repaired: 0, blueCommands: 0, greenCommands: 0, swarms: 0, ttps: [] },
    time: 0, nextWave: 0, spawnTimer: 0, spawnQueue: [], enemies: [],
    nextId: 1, eventId: 0, events: [],
    player: { x: 4.5, z: 15, yaw: 0, pitch: 0, chamber: 'datacenter' },
  };
}

function logEvent(game, text) {
  game.events.unshift({ id: ++game.eventId, text });
  game.events.length = Math.min(game.events.length, 3);
}

function beginWave(game) {
  game.wave += 1;
  game.spawnQueue = wavePlan(game.wave, game.difficulty);
  game.spawnTimer = DIFFICULTIES[game.difficulty].opening;
  game.nextWave = 0;
  game.spawnedThisWave = 0;
  logEvent(game, `WAVE ${game.wave} // ${WAVE_NAMES[game.wave - 1]}`);
}

export function startGame(role = 'red', difficulty = 'normal') {
  if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new RangeError(`Unknown difficulty: ${difficulty}`);
  const game = createGame(role);
  game.difficulty = difficulty;
  game.autoAttack = true;
  game.status = 'running';
  deployAgents(game, Object.keys(ROLES).flatMap((team) => Array(PLAYBOOK_TEAM_SIZE).fill(team)), false);
  for (const shield of Object.values(game.shields)) { shield.strength = 8; shield.time = 2; }
  beginWave(game);
  return game;
}

export function startTraining() {
  const game = createGame();
  game.difficulty = 'guided';
  game.mode = 'training';
  game.status = 'running';
  game.enemies = [{
    id: 1, type: 'ttp', x: 4.5, z: 4, health: THREATS.ttp.health,
    maxHealth: THREATS.ttp.health, attackTimer: 1000, phase: 0, trainingDummy: true, practiceGroup: 'mark',
  }];
  game.nextId = 2;
  game.allies = [
    { id: 1, role: 'blue', x: 2.5, z: 13, slot: 0, yaw: 0, temporary: false },
    { id: 2, role: 'green', x: 6.5, z: 13, slot: 1, yaw: 0, temporary: false },
  ];
  game.nextAllyId = 3;
  return game;
}

export function getActiveAssets(game) {
  if (game.chamber === 'duel') return [];
  return game.assets.filter((asset) => asset.activeWave <= (game.mode === 'training' ? 1 : Math.max(1, game.wave)));
}

export function enterDuel(game) {
  if (game.status !== 'awaiting-duel') { logEvent(game, 'CLEAR THE DATACENTER WAVES FIRST'); return false; }
  game.chamber = 'duel';
  game.status = 'running';
  game.spawnQueue = [];
  game.spawnedThisWave = 0;
  game.nextWave = 0;
  clearTrainingOrders(game);
  game.autoAttack = true;
  game.player = { x: 0, z: 10, yaw: Math.PI, pitch: 0, chamber: 'duel' };
  game.allies = [];
  game.swarmRemaining = game.swarmCooldown = game.heat = 0;
  game.overheated = false;
  for (const role of Object.keys(ROLES)) {
    game.abilityCooldowns[role] = 0;
    if (game.teamOrders[role]) game.teamOrders[role] = { targetId: null, time: 0 };
  }
  deployAgents(game, Object.keys(ROLES).flatMap((role) => Array(PLAYBOOK_TEAM_SIZE).fill(role)), false);
  const boss = spawnThreat(game, 'boss');
  boss.x = 0; boss.z = -12;
  logEvent(game, 'DUEL CHAMBER // PROTECT THE CORE UPLINK. BREAK THE DIRECTING SIGNAL.');
  return true;
}

export function togglePause(game) {
  if (game.status === 'running') {
    game.status = 'paused';
    if (game.mode === 'training' && game.trainingStep === 5) game.trainingPauseSeen = true;
  } else if (game.status === 'paused') {
    game.status = 'running';
    if (game.mode === 'training' && game.trainingStep === 5 && game.trainingPauseSeen && game.trainingInspected) game.trainingStep = 6;
  }
}

export function issueMove(game, x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new RangeError('Movement requires finite coordinates');
  if (!['running', 'paused'].includes(game.status)) return false;
  const path = findPath(game.player, { x, z }, (px, pz) => canOccupy(px, pz, 0.55, game.chamber), game.chamber === 'duel' ? 15 : ARENA_SIZE);
  if (!path) {
    logEvent(game, 'ROUTE BLOCKED // CHOOSE A CLEAR AISLE');
    return false;
  }
  game.movePath = path;
  game.moveTarget = { x, z };
  game.chaseTargetId = null;
  return true;
}

export function inspectThreat(game, id) {
  if (!game.enemies.some((enemy) => enemy.id === id)) {
    logEvent(game, 'THREAT ALREADY CONTAINED // SELECT ANOTHER TARGET');
    return false;
  }
  game.selectedEnemyId = id;
  game.selectedAssetId = null;
  if (game.mode === 'training' && game.trainingStep === 5 && game.status === 'paused') game.trainingInspected = true;
  return true;
}

export function selectThreat(game, id) {
  if (!inspectThreat(game, id)) return false;
  game.focusTargetId = id;
  game.chaseTargetId = id;
  game.pathTimer = 0;
  game.autoAttack = true;
  return true;
}

export function clearThreatMark(game) {
  if (game.focusTargetId === null) return false;
  game.focusTargetId = null;
  if (game.chaseTargetId !== null) {
    game.chaseTargetId = null;
    game.movePath = [];
    game.moveTarget = null;
  }
  logEvent(game, 'RED HOLD // STANDING TEAM FIRE STOPPED');
  return true;
}

export function selectAsset(game, id) {
  if (!Object.hasOwn(game.shields, id)) throw new RangeError(`Unknown asset: ${id}`);
  game.selectedAssetId = id;
  game.selectedEnemyId = null;
  if (game.mode === 'training' && game.trainingStep === 5 && game.status === 'paused') game.trainingInspected = true;
}

export function getTargetInfo(game, id) {
  if (id === 'core') return { ...CORE_DEFINITION, health: game.core, chamber: game.chamber };
  const asset = game.assets.find((entry) => entry.id === id);
  if (!asset) throw new RangeError(`Unknown asset: ${id}`);
  return asset;
}

export function getDatacenterStatus(game) {
  const weakest = [getTargetInfo(game, 'core'), ...getActiveAssets(game)]
    .reduce((lowest, asset) => asset.health < lowest.health ? asset : lowest);
  return { health: weakest.health, id: weakest.id, name: weakest.name };
}

export function getSuggestedSupportTarget(game, role) {
  if (!['blue', 'green'].includes(role)) throw new RangeError(`Unknown support team: ${role}`);
  if (game.mode === 'training' && game.trainingStep === 2 && role === 'blue') return 'identity';
  if (game.mode === 'training' && game.trainingStep === 3 && role === 'green') return 'app';
  const priorities = ['core', ...getActiveAssets(game).map((asset) => asset.id)].map((id) => {
    const target = getTargetInfo(game, id);
    const shield = game.shields[id];
    const pressure = game.enemies.reduce((total, enemy) => {
      const destination = enemy.targetId ?? THREATS[enemy.type].targetAsset ?? 'core';
      return total + (destination === id ? enemy.attacking ? 30 : 12 : 0);
    }, 0);
    const damage = 100 - target.health;
    const score = role === 'blue'
      ? pressure * 2 + damage * 0.6 - (shield.time > 0 ? shield.strength * 1.5 : 0)
      : damage + (damage > 60 ? 100 : 0) + (damage > 0 ? pressure * 0.2 : 0);
    return { id, score };
  });
  priorities.sort((a, b) => b.score - a.score);
  return priorities[0].id;
}

export function getTrainingInstruction(game) {
  if (game.trainingStep === 1 && game.trainingCombatPhase === 'pulse') {
    return { title: 'Break the cluster.', text: 'Three linked targets. Click Pulse.' };
  }
  if (game.trainingStep === 2 && game.teamOrders.blue.targetId === 'identity' &&
    game.teamOrders.blue.time > 0 && game.shields.identity.time > 0 && game.shields.identity.strength > 0) {
    return { title: 'Identity shielded.', text: 'Watch the incoming volley.' };
  }
  if (game.trainingStep === 5 && game.status === 'paused') {
    return game.trainingInspected
      ? { title: 'Ready to continue?', text: 'Click Resume.' }
      : { title: 'Read the scout.', text: 'Click the scout to inspect its label.' };
  }
  return TRAINING_STEPS[game.trainingStep];
}

export function selectRole(game, role) {
  if (!Object.hasOwn(ROLES, role)) throw new RangeError(`Unknown agent role: ${role}`);
  game.role = role;
  if (game.status === 'running') logEvent(game, `${ROLES[role].name} AGENT ONLINE`);
  return true;
}

function canOccupy(x, z, radius, chamber = 'datacenter') {
  const size = chamber === 'duel' ? 15 : ARENA_SIZE;
  if (Math.abs(x) > size - radius || Math.abs(z) > size - radius) return false;
  if (Math.hypot(x, z) < 1.9 + radius) return false;
  if (chamber === 'duel') return true;
  return !OBSTACLES.some((box) =>
    Math.abs(x - box.x) < box.width / 2 + radius &&
    Math.abs(z - box.z) < box.depth / 2 + radius);
}

export function moveActor(actor, dx, dz, radius = 0.55) {
  if (canOccupy(actor.x + dx, actor.z, radius, actor.chamber)) actor.x += dx;
  if (canOccupy(actor.x, actor.z + dz, radius, actor.chamber)) actor.z += dz;
}

function steerActor(actor, dx, dz, step, radius) {
  const distance = Math.hypot(dx, dz);
  if (distance < 0.001) return;
  const oldX = actor.x;
  const oldZ = actor.z;
  moveActor(actor, dx / distance * step, dz / distance * step, radius);
  // Tangential steering lets agents skirt server racks without a navigation mesh.
  if (Math.hypot(actor.x - oldX, actor.z - oldZ) < step * 0.5) {
    const side = actor.id % 2 ? 1 : -1;
    moveActor(actor, -dz / distance * step * side, dx / distance * step * side, radius);
  }
}

function hasLineOfSight(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared > 0 && to.id !== 'core') {
    const t = Math.max(0, Math.min(1, -(from.x * dx + from.z * dz) / lengthSquared));
    if (Math.hypot(from.x + t * dx, from.z + t * dz) < 1.85) return false;
  }
  return from.chamber === 'duel' || !OBSTACLES.some((obstacle) => {
    if (ASSET_DEFINITIONS.some((asset) => asset.id === to.id && asset.x === obstacle.x && asset.z === obstacle.z)) return false;
    let near = 0;
    let far = 1;
    for (const [axis, dimension] of [['x', 'width'], ['z', 'depth']]) {
      const delta = to[axis] - from[axis];
      const min = obstacle[axis] - obstacle[dimension] / 2;
      const max = obstacle[axis] + obstacle[dimension] / 2;
      if (Math.abs(delta) < 0.00001) {
        if (from[axis] < min || from[axis] > max) return false;
      } else {
        const a = (min - from[axis]) / delta;
        const b = (max - from[axis]) / delta;
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
        if (near > far) return false;
      }
    }
    return true;
  });
}

function spawnThreat(game, type) {
  const id = game.nextId++;
  const gate = (id - 1) % 4;
  const offset = ((id * 7) % 13) - 6;
  const gates = [[offset, -21], [21, offset], [offset, 21], [-21, offset]];
  const definition = THREATS[type];
  const enemy = {
    id, type, chamber: game.chamber, x: gates[gate][0], z: gates[gate][1],
    health: type === 'boss' ? DIFFICULTIES[game.difficulty].bossHealth : definition.health,
    maxHealth: type === 'boss' ? DIFFICULTIES[game.difficulty].bossHealth : definition.health, spawnedAt: game.time,
    attackTimer: DIFFICULTIES[game.difficulty].windup, phase: id * 1.7, lastHitAt: game.time,
    burst: 0,
  };
  game.enemies.push(enemy);
  game.spawnedThisWave += 1;
  if (type !== 'boss' && !game.stats.ttps.includes(definition.ttp)) game.stats.ttps.push(definition.ttp);
  if (type === 'boss') logEvent(game, 'ALERT // ONYX SLEET PROXY ENTERED THE DATACENTER');
  return enemy;
}

function damageThreat(game, enemy, damage, piercing = false, source = 'team') {
  if (enemy.trainingDummy) {
    const combatDrill = game.trainingStep === 1 && (enemy.practiceGroup === 'pulse' || (enemy.practiceGroup === 'mark' && game.focusTargetId === enemy.id));
    const swarmDrill = game.trainingStep === 4 && enemy.practiceGroup === 'swarm' && source === 'swarm';
    if (!combatDrill && !swarmDrill) return false;
  }
  enemy.health -= damage * (piercing ? 1 : 1 - (THREATS[enemy.type].armor ?? 0));
  enemy.lastHitAt = game.time;
  if (enemy.health > 0) return false;
  game.enemies = game.enemies.filter((entry) => entry.id !== enemy.id);
  game.score += THREATS[enemy.type].score;
  game.kills += 1;
  game.stats[source === 'player' ? 'playerKills' : 'teamKills'] += 1;
  if (source === 'swarm') game.stats.swarmKills += 1;
  if (game.focusTargetId === enemy.id) game.focusTargetId = null;
  if (game.chaseTargetId === enemy.id) {
    game.chaseTargetId = null; game.movePath = []; game.moveTarget = null;
  }
  logEvent(game, `${THREATS[enemy.type].name} NEUTRALIZED +${THREATS[enemy.type].score}`);
  return true;
}

export function fireShot(game, targetId = null) {
  if (game.status !== 'running' || game.fireCooldown > 0 || game.overheated) return { fired: false, killed: false };
  game.shotsFired += 1;
  game.fireCooldown = 0.16;
  game.heat = Math.min(100, game.heat + 17);
  game.overheated = game.heat >= 100;
  const enemy = game.enemies.find((entry) => entry.id === targetId);
  const killed = enemy ? damageThreat(game, enemy, ROLES[game.role].damage, false, 'player') : false;
  return { fired: true, hit: Boolean(enemy), killed };
}

function repairIntegrity(game, object, key, amount) {
  const before = object[key];
  object[key] = Math.min(100, before + amount);
  game.stats.repaired += object[key] - before;
}

export function useAbility(game, role = game.role, targetId = game.selectedAssetId) {
  if (!Object.hasOwn(ROLES, role)) throw new RangeError(`Unknown team: ${role}`);
  if (game.status !== 'running' || game.abilityCooldowns[role] > 0) return false;
  if (role !== 'red' && !targetId) {
    logEvent(game, `SELECT A DESTINATION FOR ${ROLES[role].name}`);
    return false;
  }
  if (role !== 'red' && !Object.hasOwn(game.shields, targetId)) throw new RangeError(`Unknown asset: ${targetId}`);
  if (role !== 'red' && targetId !== 'core' && !getActiveAssets(game).some((asset) => asset.id === targetId)) {
    logEvent(game, 'THAT SERVICE IS NOT ACTIVE IN THIS CHAMBER');
    return false;
  }
  game.abilityCooldowns[role] = game.mode === 'training' ? 3 : ROLES[role].cooldown;
  if (role === 'red') {
    if (game.mode === 'training' && game.trainingCombatPhase === 'pulse' && game.enemies.some((enemy) => enemy.practiceGroup === 'pulse' && Math.hypot(enemy.x - game.player.x, enemy.z - game.player.z) <= 14)) game.trainingPulseUsed = true;
    for (const enemy of [...game.enemies]) {
      if (Math.hypot(enemy.x - game.player.x, enemy.z - game.player.z) <= 14) damageThreat(game, enemy, 100, true, 'player');
    }
  } else if (role === 'blue') {
    const shield = game.shields[targetId];
    shield.strength = Math.max(shield.strength, 80);
    shield.time = Math.max(shield.time, 8);
    game.teamOrders.blue = { targetId, time: 8 };
    game.stats.blueCommands += 1;
  } else {
    const id = targetId;
    const before = getTargetInfo(game, id).health;
    if (id === 'core') repairIntegrity(game, game, 'core', 40);
    else repairIntegrity(game, getTargetInfo(game, id), 'health', 40);
    const shield = game.shields[id];
    if (shield.time > 0) shield.strength = Math.min(MAX_BARRIER, shield.strength + 10);
    game.teamOrders.green = { targetId: id, time: 10 };
    game.stats.greenCommands += 1;
    if (game.mode === 'training' && game.trainingStep === 3 && id === 'app' && getTargetInfo(game, id).health > before) enterTrainingStep(game, 4);
  }
  logEvent(game, `${ROLES[role].ability} // ${role !== 'red' ? getTargetInfo(game, targetId).name : 'TEAM ORDER CONFIRMED'}`);
  return true;
}

function formationPositions(center, count) {
  const positions = [];
  for (let ring = 0; ring < 5 && positions.length < count; ring++) {
    for (let slot = 0; slot < 48 && positions.length < count; slot++) {
      const angle = slot * Math.PI * (3 - Math.sqrt(5));
      const radius = (center.id === 'player' ? 3.2 : 1.8) + ring * 1.1;
      const x = center.x + Math.sin(angle) * radius;
      const z = center.z + Math.cos(angle) * radius;
      if (canOccupy(x, z, 0.32, center.chamber)) positions.push({ x, z });
    }
  }
  if (positions.length !== count) throw new Error('No safe formation available for the response team');
  return positions;
}

function deployAgents(game, roles, temporary) {
  const anchors = organizationTargets(game);
  const formations = anchors.map((anchor) => formationPositions(anchor, roles.length));
  const redFormation = formationPositions({ ...game.player, id: 'player' }, roles.length);
  game.allies.push(...roles.map((role, slot) => ({
    ...(role === 'red' ? redFormation : formations[slot % anchors.length])[slot],
    id: game.nextAllyId++, slot, role, temporary, chamber: game.chamber,
    actionTimer: slot / roles.length * 0.9, yaw: game.player.yaw,
  })));
}

export function useSwarm(game) {
  if (game.status !== 'running' || game.swarmCooldown > 0) return false;
  if (game.mode === 'training' && game.trainingStep !== 4) {
    logEvent(game, 'BLUE: REINFORCEMENTS UNLOCK AFTER THE SUPPORT DRILLS');
    return false;
  }
  if (game.role === 'blue' && !game.selectedAssetId) {
    logEvent(game, 'SELECT A DESTINATION FOR BLUE');
    return false;
  }
  deployAgents(game, Array(SWARM_AGENT_COUNT).fill(game.role), true);
  assignSwarmTargets(game);
  game.swarmRemaining = SWARM_DURATION;
  game.swarmCooldown = SWARM_COOLDOWN;
  game.stats.swarms += 1;
  if (game.mode === 'training' && game.trainingStep === 4) game.trainingSwarmUsed = true;
  if (game.role === 'blue') {
    game.shields[game.selectedAssetId] = { strength: MAX_BARRIER, time: SWARM_DURATION };
    game.teamOrders.blue = { targetId: game.selectedAssetId, time: SWARM_DURATION };
  }
  logEvent(game, `${ROLES[game.role].name} SWARM ONLINE // ${SWARM_AGENT_COUNT} AGENTS`);
  return true;
}

function organizationTargets(game) {
  return [{ ...CORE_DEFINITION, chamber: game.chamber }, ...getActiveAssets(game)];
}

function updateAdversary(game, enemy, dt) {
  enemy.decisionTimer = Math.max(0, (enemy.decisionTimer ?? 0) - dt);
  if (enemy.decisionTimer > 0) return;
  const options = organizationTargets(game).map((target) => {
    const shield = game.shields[target.id];
    const recovering = game.teamOrders.green.time > 0 && game.teamOrders.green.targetId === target.id;
    return {
      id: target.id,
      score: 100 - getTargetInfo(game, target.id).health - (shield.time > 0 ? shield.strength * 2 : 0)
        - (recovering ? 20 : 0) - Math.hypot(target.x - enemy.x, target.z - enemy.z) * 0.3,
    };
  }).sort((a, b) => b.score - a.score);
  const targetId = options[0].id;
  if (enemy.strategyTargetId !== targetId) {
    const protectedAsset = Object.values(game.shields).some((shield) => shield.time > 0 && shield.strength >= 40);
    game.adversary = {
      targetId, revision: game.adversary.revision + 1, changedAt: game.time,
      reason: protectedAsset ? 'bypass-shield' : game.teamOrders.green.time > 0 ? 'pressure-recovery' : 'find-opening',
    };
    enemy.strategyTargetId = targetId;
    logEvent(game, `PROXY ADAPTED // PRESSURE ON ${getTargetInfo(game, targetId).name}`);
  }
  enemy.decisionTimer = 6;
}

function tickReinforcements(game, dt) {
  game.swarmCooldown = Math.max(0, game.swarmCooldown - dt);
  if (game.swarmRemaining > 0) {
    game.swarmRemaining = Math.max(0, game.swarmRemaining - dt);
    if (game.swarmRemaining === 0) {
      game.allies = game.allies.filter((ally) => !ally.temporary);
      logEvent(game, 'SWARM EXTRACTED // PLAYBOOK TEAMS REMAIN ACTIVE');
    }
  }
}

function tickAgents(game, dt) {
  assignSwarmTargets(game);
  for (const ally of game.allies) {
    if (game.mode === 'training' && !ally.temporary) continue;
    ally.actionTimer -= dt;
    let target;
    if (ally.role === 'red') {
      if (ally.temporary && !game.enemies.some((enemy) => enemy.id === ally.targetId)) assignSwarmTargets(game);
      target = game.enemies.find((enemy) => enemy.id === (ally.temporary ? ally.targetId : game.focusTargetId));
      const visibleTarget = target && Math.hypot(target.x - ally.x, target.z - ally.z) <= 18 && hasLineOfSight(ally, target);
      if (!target) {
        const formationSize = ally.temporary ? SWARM_AGENT_COUNT : PLAYBOOK_TEAM_SIZE;
        const angle = (ally.slot % formationSize) / formationSize * Math.PI * 2;
        const radius = ally.temporary ? 3.5 : 3.1;
        steerActor(ally, game.player.x + Math.sin(angle) * radius - ally.x, game.player.z + Math.cos(angle) * radius - ally.z, dt * 5, 0.32);
        continue;
      }
      const dx = target.x - ally.x;
      const dz = target.z - ally.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 10 || !visibleTarget) steerActor(ally, dx, dz, dt * 5.8, 0.32);
      ally.yaw = Math.atan2(dx, dz);
      if (ally.actionTimer > 0 || distance > 18 || !hasLineOfSight(ally, target)) continue;
      game.shotsFired += 1;
      const targetHeight = target.type === 'boss' ? 2.4 : target.type === 'swarm' ? 0.85 : 1.3;
      game.swarmActions.push({ role: ally.role, targetId: target.id, temporary: ally.temporary, from: { x: ally.x, y: 1.05, z: ally.z }, to: { x: target.x, y: targetHeight, z: target.z } });
      damageThreat(game, target, Math.round(ROLES[ally.role].damage * (ally.temporary ? 0.4 : 0.18)), false, ally.temporary ? 'swarm' : 'team');
      ally.actionTimer = 0.8 + ally.slot % 4 * 0.06;
    } else {
      const anchors = organizationTargets(game);
      const order = game.teamOrders[ally.role];
      const priority = order.time > 0 ? anchors.find((anchor) => anchor.id === order.targetId) : null;
      const anchor = priority ?? anchors[ally.slot % anchors.length];
      const formationSize = ally.temporary ? SWARM_AGENT_COUNT : PLAYBOOK_TEAM_SIZE;
      const angle = (ally.slot % formationSize) / formationSize * Math.PI * 2 + game.time * 0.2;
      const radius = anchor.radius + 1.2;
      steerActor(ally, anchor.x + Math.sin(angle) * radius - ally.x, anchor.z + Math.cos(angle) * radius - ally.z, dt * 5, 0.32);
      ally.yaw = Math.atan2(anchor.x - ally.x, anchor.z - ally.z);
      if (ally.actionTimer > 0) continue;
      const shield = game.shields[anchor.id];
      if (ally.role === 'blue') {
        const cap = priority ? 80 : 12;
        if (shield.strength < cap) shield.strength = Math.min(cap, shield.strength + (priority ? 1 : 0.25));
        if (priority || shield.strength <= 12) shield.time = Math.max(shield.time, 1.1);
      } else {
        if (anchor.id === 'core') repairIntegrity(game, game, 'core', priority ? 0.5 : 0.15);
        else repairIntegrity(game, anchor, 'health', priority ? 0.5 : 0.15);
        if (shield.time > 0 && priority) shield.strength = Math.min(MAX_BARRIER, shield.strength + 0.5);
      }
      game.swarmActions.push({ role: ally.role, from: { x: ally.x, y: 1.05, z: ally.z }, to: { x: anchor.x, y: anchor.height / 2, z: anchor.z } });
      ally.actionTimer = 1;
    }
  }
  for (let i = 0; i < game.allies.length; i++) {
    for (let j = i + 1; j < game.allies.length; j++) {
      const a = game.allies[i];
      const b = game.allies[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= 0.85) continue;
      const angle = distance > 0.001 ? Math.atan2(dz, dx) : (i + j) * 2.4;
      const push = Math.min((0.85 - distance) / 2, dt * 2.5);
      moveActor(a, -Math.cos(angle) * push, -Math.sin(angle) * push, 0.32);
      moveActor(b, Math.cos(angle) * push, Math.sin(angle) * push, 0.32);
    }
  }
}

function assignSwarmTargets(game) {
  const agents = game.allies.filter((ally) => ally.temporary && ally.role === 'red');
  const quotas = new Map(game.enemies.map((enemy, index) => [
    enemy.id, Math.floor(agents.length / game.enemies.length) + (index < agents.length % game.enemies.length ? 1 : 0),
  ]));
  for (const agent of agents) {
    let target = game.enemies.find((enemy) => enemy.id === agent.targetId && quotas.get(enemy.id) > 0);
    if (!target) {
      target = game.enemies.filter((enemy) => quotas.get(enemy.id) > 0)
        .sort((a, b) => Math.hypot(a.x - agent.x, a.z - agent.z) - Math.hypot(b.x - agent.x, b.z - agent.z))[0];
    }
    agent.targetId = target?.id ?? null;
    if (target) quotas.set(target.id, quotas.get(target.id) - 1);
  }
}

function takeDamage(game, damage, target, penetration = 0, minimumIntegrity = 0) {
  damage *= DIFFICULTIES[game.difficulty].damage;
  const shield = game.shields[target.id];
  const absorbed = shield.time > 0 ? Math.min(shield.strength, damage * (1 - penetration)) : 0;
  shield.strength -= absorbed;
  game.stats.shielded += absorbed;
  if (absorbed > 0) game.shieldEvents.push({ targetId: target.id, amount: absorbed });
  const before = target.id === 'core' ? game.core : target.health;
  const remaining = Math.min(damage - absorbed, Math.max(0, before - minimumIntegrity));
  if (target.id === 'core') game.core = before - remaining;
  else target.health = before - remaining;
  if (remaining > 0) game.damageEvents.push({ targetId: target.id, amount: remaining });
}

function tickHero(game, dt) {
  game.playerShots = [];
  game.pathTimer = Math.max(0, game.pathTimer - dt);
  const chosen = game.enemies.find((enemy) => enemy.id === game.chaseTargetId);
  if (chosen && game.pathTimer === 0 && game.autoAttack &&
    (Math.hypot(chosen.x - game.player.x, chosen.z - game.player.z) > 14 || !hasLineOfSight(game.player, chosen))) {
    const distance = Math.hypot(chosen.x - game.player.x, chosen.z - game.player.z);
    const standOff = hasLineOfSight(game.player, chosen) ? 10 : 2;
    const ratio = Math.min(standOff, distance) / (distance || 1);
    const goal = { x: chosen.x + (game.player.x - chosen.x) * ratio, z: chosen.z + (game.player.z - chosen.z) * ratio };
    const path = findPath(game.player, goal, (x, z) => canOccupy(x, z, 0.55, game.chamber), game.chamber === 'duel' ? 15 : ARENA_SIZE);
    if (path) {
      game.movePath = path;
      game.moveTarget = goal;
    }
    game.pathTimer = 0.75;
  } else if (chosen && Math.hypot(chosen.x - game.player.x, chosen.z - game.player.z) <= 14 && hasLineOfSight(game.player, chosen)) {
    game.movePath = [];
    game.moveTarget = null;
  }
  let remaining = dt * 6;
  while (game.movePath.length && remaining > 0) {
    const point = game.movePath[0];
    const distance = Math.hypot(point.x - game.player.x, point.z - game.player.z);
    if (distance < 0.06) {
      game.movePath.shift();
      continue;
    }
    const step = Math.min(remaining, distance);
    const dx = (point.x - game.player.x) / distance * step;
    const dz = (point.z - game.player.z) / distance * step;
    moveActor(game.player, dx, dz);
    game.player.yaw = Math.atan2(dx, dz);
    remaining -= step;
  }
  if (!game.movePath.length) game.moveTarget = null;
  if (!game.autoAttack || (game.mode === 'training' && game.trainingStep !== 1)) return;
  const target = game.enemies.find((enemy) => enemy.id === game.focusTargetId &&
    Math.hypot(enemy.x - game.player.x, enemy.z - game.player.z) <= 15 && hasLineOfSight(game.player, enemy));
  if (!target) return;
  game.player.yaw = Math.atan2(target.x - game.player.x, target.z - game.player.z);
  const shot = fireShot(game, target.id);
  if (shot.fired) game.playerShots.push({
    from: { x: game.player.x, y: 1.35, z: game.player.z },
    to: { x: target.x, y: target.type === 'boss' ? 2.4 : 1.2, z: target.z },
  });
}

function practiceThreat(game, type, group, x, z, health = THREATS[type].health) {
  const enemy = {
    id: game.nextId++, type, x, z, health, maxHealth: health, attackTimer: 4,
    phase: game.nextId * 1.7, trainingDummy: true, practiceGroup: group,
  };
  game.enemies.push(enemy);
  return enemy;
}

function clearTrainingOrders(game) {
  game.selectedEnemyId = game.selectedAssetId = game.focusTargetId = game.chaseTargetId = null;
  game.movePath = [];
  game.moveTarget = null;
  game.autoAttack = false;
}

function pulseTargets(game) {
  for (const [x, z] of [[3, 4], [4.5, 3.2], [6, 4]]) practiceThreat(game, 'shell', 'pulse', x, z, 100);
}

function enterTrainingStep(game, step) {
  game.trainingStep = step;
  clearTrainingOrders(game);
  game.enemies = [];
  if (step === 2) {
    game.core = 100;
    getTargetInfo(game, 'identity').health = 100;
    getTargetInfo(game, 'app').health = 100;
    for (const shield of Object.values(game.shields)) { shield.strength = 0; shield.time = 0; }
    game.abilityCooldowns.blue = game.abilityCooldowns.green = 0;
    game.trainingVolleyTimer = 4;
    practiceThreat(game, 'ioc', 'volley', -8, -14);
  } else if (step === 3) {
    getTargetInfo(game, 'app').health = 64;
  } else if (step === 4) {
    game.allies = game.allies.filter((ally) => !ally.temporary);
    game.swarmCooldown = game.swarmRemaining = 0;
    game.trainingSwarmUsed = false;
    for (const [x, z] of [[-1, 4], [1.5, 3], [4.5, 2.5], [7, 3], [9, 4]]) {
      practiceThreat(game, 'ttp', 'swarm', x, z, 84);
    }
  } else if (step === 5) {
    game.allies = game.allies.filter((ally) => !ally.temporary);
    game.swarmRemaining = 0;
    practiceThreat(game, 'ttp', 'inspect', 4.5, 4);
  }
}

function tickTraining(game, dt) {
  if (game.trainingStep === 0 && Math.hypot(game.player.x - TRAINING_GOAL.x, game.player.z - TRAINING_GOAL.z) < 0.8) {
    game.trainingStep = 1;
  }
  if (game.trainingStep === 1) {
    if (game.trainingCombatPhase === 'mark' && !game.enemies.some((enemy) => enemy.practiceGroup === 'mark')) {
      game.trainingCombatPhase = 'pulse';
      clearTrainingOrders(game);
      pulseTargets(game);
      game.abilityCooldowns.red = 0;
    } else if (game.trainingCombatPhase === 'pulse' && !game.enemies.some((enemy) => enemy.practiceGroup === 'pulse')) {
      if (game.trainingPulseUsed) enterTrainingStep(game, 2);
      else { clearTrainingOrders(game); pulseTargets(game); }
    }
  } else if (game.trainingStep === 2) {
    game.trainingVolleyTimer -= dt;
    const attacker = game.enemies.find((enemy) => enemy.practiceGroup === 'volley');
    attacker.attacking = true;
    attacker.targetId = 'identity';
    attacker.attackTimer = game.trainingVolleyTimer;
    if (game.trainingVolleyTimer <= 0) {
      const target = getTargetInfo(game, 'identity');
      const before = game.stats.shielded;
      takeDamage(game, 20, target, 0, 65);
      game.threatActions.push({ type: 'ioc', from: { x: attacker.x, y: 1.3, z: attacker.z }, to: { x: target.x, y: 1.3, z: target.z } });
      game.trainingVolleyTimer = 4;
      if (game.teamOrders.blue.targetId === 'identity' && game.teamOrders.blue.time > 0 &&
        game.stats.shielded > before) enterTrainingStep(game, 3);
    }
  } else if (game.trainingStep === 4 && game.trainingSwarmUsed &&
    !game.enemies.some((enemy) => enemy.practiceGroup === 'swarm')) {
    enterTrainingStep(game, 5);
  }
}

export function tickGame(game, dt) {
  if (game.status !== 'running') return;
  game.threatActions = [];
  game.swarmActions = [];
  game.shieldEvents = [];
  game.damageEvents = [];
  if (game.mode === 'mission' && getDatacenterStatus(game).health <= 0) {
    game.status = 'lost';
    return;
  }
  game.time += dt;
  game.heat = Math.max(0, game.heat - dt * 23);
  if (game.overheated && game.heat <= 30) game.overheated = false;
  game.fireCooldown = Math.max(0, game.fireCooldown - dt);
  for (const role of Object.keys(ROLES)) game.abilityCooldowns[role] = Math.max(0, game.abilityCooldowns[role] - dt);
  for (const order of Object.values(game.teamOrders)) order.time = Math.max(0, order.time - dt);
  for (const shield of Object.values(game.shields)) {
    shield.time = Math.max(0, shield.time - dt);
    if (shield.time === 0) shield.strength = 0;
  }
  const settings = DIFFICULTIES[game.difficulty];
  game.spawnTimer -= dt;
  if (game.mode === 'mission' && game.spawnQueue.length && game.spawnTimer <= 0 && game.enemies.length < settings.maxHostiles) {
    const openingPair = game.wave === 1 && game.spawnedThisWave === 0;
    const enemy = spawnThreat(game, game.spawnQueue.shift());
    if (openingPair) {
      enemy.x = -8; enemy.z = -16;
      const other = spawnThreat(game, game.spawnQueue.shift());
      other.x = 8; other.z = -16;
      logEvent(game, 'BLUE: IDENTITY AND PUBLIC APPS. MARK ONE; SHIELD THE OTHER.');
    }
    game.spawnTimer = settings.spawnInterval;
  }
  tickHero(game, dt);
  if (game.status !== 'running') return;
  tickReinforcements(game, dt);
  if (game.mode === 'training') {
    tickAgents(game, dt);
    tickTraining(game, dt);
    return;
  }
  tickAgents(game, dt);
  if (game.status !== 'running') return;
  for (const enemy of [...game.enemies]) {
    const definition = THREATS[enemy.type];
    if (enemy.type === 'shell' && game.time - (enemy.lastHitAt ?? 0) > 2) enemy.health = Math.min(definition.health, enemy.health + dt * 6);
    if (enemy.type === 'boss') {
      updateAdversary(game, enemy, dt);
    }
    const assets = organizationTargets(game);
    const preferred = assets.find((asset) => asset.id === (enemy.strategyTargetId ?? definition.targetAsset));
    const nearest = assets.reduce((best, asset) => Math.hypot(asset.x - enemy.x, asset.z - enemy.z) < Math.hypot(best.x - enemy.x, best.z - enemy.z) ? asset : best);
    const target = preferred ?? nearest;
    const dx = target.x - enemy.x;
    const dz = target.z - enemy.z;
    const distance = Math.hypot(dx, dz);
    const attackRange = Math.max(target.radius + definition.radius, definition.range);
    enemy.targetId = target.id;
    enemy.attacking = distance <= attackRange && (definition.range === 0 || hasLineOfSight(enemy, target));
    const enraged = enemy.type === 'boss' && enemy.health < (enemy.maxHealth ?? definition.health) / 2;
    if (distance > attackRange || (definition.range > 0 && !hasLineOfSight(enemy, target))) {
      const step = definition.speed * settings.speed * (enraged ? 1.65 : 1) * dt;
      steerActor(enemy, dx, dz, step, definition.radius);
    } else {
      enemy.attackTimer -= dt;
      if (enemy.attackTimer <= 0) {
        takeDamage(game, definition.damage, target, definition.penetration);
        game.threatActions.push({ type: enemy.type, from: { x: enemy.x, y: 1.3, z: enemy.z }, to: { x: target.x, y: target.height / 2, z: target.z } });
        enemy.burst = (enemy.burst ?? 0) + 1;
        enemy.attackTimer = enemy.type === 'ioc' && enemy.burst % 3 !== 0 ? 0.35 : definition.interval * (enraged ? 0.75 : 1);
      }
    }
  }
  if (getDatacenterStatus(game).health <= 0) {
    game.status = 'lost';
    return;
  }
  if (!game.spawnQueue.length && !game.enemies.length) {
    if (game.chamber === 'duel') {
      game.status = 'won';
      game.score += Math.round(game.core * 10);
    } else if (game.wave === FINAL_WAVE) {
      game.status = 'awaiting-duel';
      logEvent(game, 'FLOOR SECURED // ENTER THE DUEL CHAMBER');
    } else if (game.nextWave === 0) {
      game.nextWave = settings.intermission;
      logEvent(game, 'SECTOR CLEAR // REPOSITION AND PREPARE');
    } else {
      game.nextWave = Math.max(0, game.nextWave - dt);
      if (game.nextWave === 0) beginWave(game);
    }
  }
}

import { findPath } from './navigation.js';

