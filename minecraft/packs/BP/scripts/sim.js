// Pure game rules, ported from src/game.js in Perception-SOC-Game (v0.4.0).
// Nothing in this file touches the Minecraft API, so it runs under `node --test`.
// Positions are arena-local blocks: x east, z south, origin at the Perception Core.

export const ARENA_HALF = 24;
export const MAX_INTEGRITY = 100;
export const MAX_BARRIER = 100;
/** The floor is secured after this wave. The original then moves to the Onyx duel, which is not ported yet. */
export const FINAL_WAVE = 3;

export const DIFFICULTIES = {
  easy: { name: 'Easy', waveSizes: [4, 6, 5], spawnInterval: 7, maxHostiles: 4, damage: 0.3, intermission: 10, opening: 2 },
  normal: { name: 'Normal', waveSizes: [6, 9, 7], spawnInterval: 5, maxHostiles: 5, damage: 0.5, intermission: 8, opening: 2 },
  hard: { name: 'Hard', waveSizes: [8, 12, 10], spawnInterval: 2.5, maxHostiles: 8, damage: 1, intermission: 6, opening: 2 },
};

export const SERVICES = [
  { id: 'identity', name: 'IDENTITY GATEWAY', shortName: 'Identity', marker: '1', color: '§6', activeWave: 1, x: -8, z: -7 },
  { id: 'app', name: 'PUBLIC APP CLUSTER', shortName: 'Public app', marker: '2', color: '§d', activeWave: 1, x: 8, z: -7 },
  { id: 'data', name: 'DATA VAULT', shortName: 'Data vault', marker: '3', color: '§5', activeWave: 2, x: -8, z: 7 },
  { id: 'backup', name: 'RECOVERY SERVER', shortName: 'Recovery', marker: '4', color: '§3', activeWave: 3, x: 8, z: 7 },
  { id: 'core', name: 'PERCEPTION CORE', shortName: 'Core', marker: 'P', color: '§f', activeWave: 1, x: 0, z: 0 },
];

export const ROLES = {
  // The original pulse deals 100 against 45-170 health. Threat health here is about
  // 0.35 of the original, so the pulse is too: it clears lesser threats and takes
  // roughly 58% off a Web Shell Anchor, ignoring its armour.
  red: { name: 'RED', ability: 'BREACH PULSE', cooldown: 14, pulseDamage: 35, pulseRadius: 14 },
  blue: { name: 'BLUE', ability: 'AEGIS FIELD', cooldown: 16, shield: 80, duration: 8 },
  green: { name: 'GREEN', ability: 'RESTORE PROTOCOL', cooldown: 18, repair: 40, shieldRepair: 10 },
};

// `damage` is integrity removed per landed hit, before the difficulty multiplier.
// Hit rates live in the entity files; the exploiter's value keeps the original
// 7.5 integrity/second at Minecraft's one-second melee rhythm.
// `health` is rescaled for Minecraft weapons and must match the entity files.
export const THREATS = {
  scout: { name: 'ARTEX SCOUT', ttp: 'T1595', technique: 'Active Scanning', damage: 7, score: 120, health: 20 },
  sprayer: { name: 'CREDENTIAL SPRAYER', ttp: 'T1110.003', technique: 'Password Spraying', damage: 10, score: 180, health: 30, targetAsset: 'identity' },
  exploiter: { name: 'ARTEX EXPLOITER', ttp: 'T1190', technique: 'Exploit Public-Facing Application', damage: 7.5, penetration: 0.2, score: 120, health: 16, targetAsset: 'app' },
  // 40% armour; regenerates after two seconds without a hit (6 of 170 per second
  // in the original, the same share of 60 here). Breach Pulse ignores the armour.
  shell: { name: 'WEB SHELL ANCHOR', ttp: 'T1505.003', technique: 'Web Shell', damage: 9, score: 420, health: 60, armor: 0.4, regenPerSecond: 2.1, regenDelay: 2, targetAsset: 'app' },
};
export const WAVE_NAMES = ['ARTEX RECONNAISSANCE', 'CONTAIN THE ATTACK CHAIN', 'SECURE THE FLOOR'];

export function wavePlan(wave, difficulty = 'normal') {
  if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new RangeError(`Unknown difficulty: ${difficulty}`);
  const plans = [
    ['sprayer', 'exploiter', 'scout', 'sprayer', 'exploiter', 'scout', 'sprayer', 'exploiter'],
    ['exploiter', 'sprayer', 'shell', 'scout', 'exploiter', 'scout', 'exploiter', 'sprayer', 'scout', 'shell', 'exploiter', 'sprayer'],
    ['exploiter', 'shell', 'sprayer', 'exploiter', 'sprayer', 'exploiter', 'scout', 'shell', 'sprayer', 'scout'],
  ];
  if (!plans[wave - 1]) return [];
  return plans[wave - 1].slice(0, DIFFICULTIES[difficulty].waveSizes[wave - 1]);
}

export function createMission(difficulty = 'normal') {
  if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new RangeError(`Unknown difficulty: ${difficulty}`);
  const mission = {
    status: 'running', difficulty, wave: 0, time: 0, score: 0, kills: 0,
    integrity: Object.fromEntries(SERVICES.map(({ id }) => [id, MAX_INTEGRITY])),
    shields: Object.fromEntries(SERVICES.map(({ id }) => [id, { strength: 0, time: 0 }])),
    cooldowns: { red: 0, blue: 0, green: 0 },
    spawnQueue: [], spawnTimer: 0, spawnedThisWave: 0, nextId: 1,
    /** Seconds until the next wave while the floor is clear; 0 during a wave. */
    nextWave: 0,
    stats: { shielded: 0, repaired: 0, damageTaken: 0, pulses: 0, blueCommands: 0, greenCommands: 0, ttps: [] },
    events: [],
  };
  beginWave(mission);
  return mission;
}

function beginWave(mission) {
  mission.wave += 1;
  mission.spawnQueue = wavePlan(mission.wave, mission.difficulty);
  mission.spawnTimer = DIFFICULTIES[mission.difficulty].opening;
  mission.spawnedThisWave = 0;
  mission.events.push(`WAVE ${mission.wave} // ${WAVE_NAMES[mission.wave - 1]}`);
}

export function getActiveServices(mission) {
  return SERVICES.filter((service) => service.activeWave <= Math.max(1, mission.wave));
}

export function getService(id) {
  const service = SERVICES.find((entry) => entry.id === id);
  if (!service) throw new RangeError(`Unknown service: ${id}`);
  return service;
}

/** Datacenter health is the weakest active service, as in the original. */
export function getDatacenterStatus(mission) {
  return getActiveServices(mission)
    .map((service) => ({ id: service.id, name: service.name, health: mission.integrity[service.id] }))
    .reduce((lowest, entry) => (entry.health < lowest.health ? entry : lowest));
}

export function getWaveProgress(mission, alive) {
  return {
    total: mission.spawnedThisWave + mission.spawnQueue.length,
    cleared: mission.spawnedThisWave - alive,
    active: alive,
    incoming: mission.spawnQueue.length,
    remaining: alive + mission.spawnQueue.length,
  };
}

function spawnRequest(mission, type) {
  const id = mission.nextId++;
  const gate = (id - 1) % 4;
  const offset = ((id * 7) % 13) - 6;
  const [x, z] = [[offset, -21], [21, offset], [offset, 21], [-21, offset]][gate];
  mission.spawnedThisWave += 1;
  if (!mission.stats.ttps.includes(THREATS[type].ttp)) mission.stats.ttps.push(THREATS[type].ttp);
  return { type, x, z };
}

/**
 * Advance the mission clock. `alive` is the number of threats currently in the
 * world. Returns the threats to spawn this step: [{ type, x, z }].
 */
export function tickMission(mission, dt, alive) {
  if (mission.status !== 'running') return [];
  const settings = DIFFICULTIES[mission.difficulty];
  mission.time += dt;
  for (const role of Object.keys(mission.cooldowns)) mission.cooldowns[role] = Math.max(0, mission.cooldowns[role] - dt);
  for (const shield of Object.values(mission.shields)) {
    shield.time = Math.max(0, shield.time - dt);
    if (shield.time === 0) shield.strength = 0;
  }
  const spawns = [];
  mission.spawnTimer -= dt;
  if (mission.spawnQueue.length && mission.spawnTimer <= 0 && alive < settings.maxHostiles) {
    const openingPair = mission.wave === 1 && mission.spawnedThisWave === 0;
    const first = spawnRequest(mission, mission.spawnQueue.shift());
    spawns.push(first);
    if (openingPair && mission.spawnQueue.length) {
      // Identity and the public app come under pressure together.
      Object.assign(first, { x: -8, z: -16 });
      spawns.push(Object.assign(spawnRequest(mission, mission.spawnQueue.shift()), { x: 8, z: -16 }));
      mission.events.push('BLUE: IDENTITY AND PUBLIC APPS. FIGHT ONE; SHIELD THE OTHER.');
    }
    mission.spawnTimer = settings.spawnInterval;
  }
  if (!spawns.length && !mission.spawnQueue.length && alive === 0 && mission.spawnedThisWave > 0) {
    if (mission.wave >= FINAL_WAVE) {
      mission.status = 'won';
      mission.score += Math.round(mission.integrity.core * 10);
      mission.events.push('FLOOR SECURED // CALDOVA STAYED ONLINE');
    } else if (mission.nextWave === 0) {
      // Breathing room: ten seconds on Easy, eight on Normal, six on Hard.
      mission.nextWave = settings.intermission;
      mission.events.push('SECTOR CLEAR // REPOSITION AND PREPARE');
    } else {
      mission.nextWave = Math.max(0, mission.nextWave - dt);
      if (mission.nextWave === 0) beginWave(mission);
    }
  }
  return spawns;
}

/** A threat of `type` landed a hit on service `id`. Shields absorb first. */
export function applyHit(mission, id, type) {
  if (mission.status !== 'running') return { absorbed: 0, dealt: 0 };
  if (!Object.hasOwn(THREATS, type)) throw new RangeError(`Unknown threat: ${type}`);
  if (!Object.hasOwn(mission.integrity, id)) throw new RangeError(`Unknown service: ${id}`);
  const threat = THREATS[type];
  const damage = threat.damage * DIFFICULTIES[mission.difficulty].damage;
  const shield = mission.shields[id];
  const absorbed = shield.time > 0 ? Math.min(shield.strength, damage * (1 - (threat.penetration ?? 0))) : 0;
  shield.strength -= absorbed;
  const dealt = Math.min(damage - absorbed, mission.integrity[id]);
  mission.integrity[id] -= dealt;
  mission.stats.shielded += absorbed;
  mission.stats.damageTaken += dealt;
  if (mission.integrity[id] <= 0) {
    mission.status = 'lost';
    mission.lostService = id;
    mission.events.push(`${getService(id).name} WENT DARK`);
  }
  return { absorbed, dealt };
}

export function recordKill(mission, type) {
  if (!Object.hasOwn(THREATS, type)) return 0;
  mission.kills += 1;
  mission.score += THREATS[type].score;
  return THREATS[type].score;
}

function ready(mission, role) {
  return mission.status === 'running' && mission.cooldowns[role] <= 0;
}

function isActive(mission, id) {
  return getActiveServices(mission).some((service) => service.id === id);
}

/** Red: the caller applies ROLES.red.pulseDamage to threats in range. */
export function usePulse(mission) {
  if (!ready(mission, 'red')) return false;
  mission.cooldowns.red = ROLES.red.cooldown;
  mission.stats.pulses += 1;
  return true;
}

/** Blue: an 80-point shield on one active service for eight seconds. */
export function useShield(mission, id) {
  if (!ready(mission, 'blue') || !isActive(mission, id)) return false;
  const shield = mission.shields[id];
  shield.strength = Math.max(shield.strength, ROLES.blue.shield);
  shield.time = Math.max(shield.time, ROLES.blue.duration);
  mission.cooldowns.blue = ROLES.blue.cooldown;
  mission.stats.blueCommands += 1;
  return true;
}

/** Green: restore up to 40 integrity, and top up a shield that is already live. */
export function useRepair(mission, id) {
  if (!ready(mission, 'green') || !isActive(mission, id)) return false;
  const before = mission.integrity[id];
  mission.integrity[id] = Math.min(MAX_INTEGRITY, before + ROLES.green.repair);
  mission.stats.repaired += mission.integrity[id] - before;
  const shield = mission.shields[id];
  if (shield.time > 0) shield.strength = Math.min(MAX_BARRIER, shield.strength + ROLES.green.shieldRepair);
  mission.cooldowns.green = ROLES.green.cooldown;
  mission.stats.greenCommands += 1;
  return true;
}

/**
 * Which service should Blue or Green help when the player has not picked one?
 * `pressure` maps service id to a number: 30 per threat attacking it, 12 per
 * threat heading for it (the weights the original game uses).
 */
export function suggestSupportTarget(mission, role, pressure = {}) {
  if (!['blue', 'green'].includes(role)) throw new RangeError(`Unknown support team: ${role}`);
  return getActiveServices(mission).map(({ id }) => {
    const shield = mission.shields[id];
    const load = pressure[id] ?? 0;
    const damage = MAX_INTEGRITY - mission.integrity[id];
    const score = role === 'blue'
      ? load * 2 + damage * 0.6 - (shield.time > 0 ? shield.strength * 1.5 : 0)
      : damage + (damage > 60 ? 100 : 0) + (damage > 0 ? load * 0.2 : 0);
    return { id, score };
  }).sort((a, b) => b.score - a.score)[0].id;
}

/**
 * Health a regenerating threat gets back this step, given the seconds since it
 * was last hit. Zero for threats that do not regenerate.
 */
export function regenAmount(type, secondsSinceHit, dt) {
  const threat = THREATS[type];
  if (!threat?.regenPerSecond || secondsSinceHit <= threat.regenDelay) return 0;
  return threat.regenPerSecond * dt;
}

/** Take the queued radio lines, oldest first. */
export function drainEvents(mission) {
  return mission.events.splice(0);
}
