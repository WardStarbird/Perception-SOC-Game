import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as sim from '../packs/BP/scripts/sim.js';
import { BLOCKS } from '../packs/BP/scripts/blocks.js';

const run = (mission, seconds, alive = 0) => {
  const spawned = [];
  for (let t = 0; t < seconds; t += 0.2) spawned.push(...sim.tickMission(mission, 0.2, typeof alive === 'function' ? alive() : alive));
  return spawned;
};

test('wave sizes match the original difficulty table', () => {
  const sizes = (d) => [1, 2, 3].map((wave) => sim.wavePlan(wave, d).length);
  assert.deepEqual(sizes('easy'), [4, 6, 5]);
  assert.deepEqual(sizes('normal'), [6, 9, 7]);
  assert.deepEqual(sizes('hard'), [8, 12, 10]);
  assert.deepEqual(sim.wavePlan(4, 'hard'), []);
  assert.throws(() => sim.wavePlan(1, 'nightmare'), RangeError);
});

test('the Web Shell Anchor first appears in wave 2', () => {
  assert.ok(!sim.wavePlan(1, 'hard').includes('shell'));
  assert.equal(sim.wavePlan(2, 'hard').filter((type) => type === 'shell').length, 2);
  assert.equal(sim.wavePlan(3, 'hard').filter((type) => type === 'shell').length, 2);
  assert.equal(sim.wavePlan(2, 'easy')[2], 'shell');
});

test('the opening pair pressures Identity and the public app together', () => {
  const mission = sim.createMission('normal');
  const spawned = run(mission, 2.4);
  assert.deepEqual(spawned.map((s) => [s.type, s.x, s.z]), [['sprayer', -8, -16], ['exploiter', 8, -16]]);
});

test('spawning respects the concurrent threat cap and stays inside the arena', () => {
  const mission = sim.createMission('normal');
  let alive = 0;
  const spawned = [];
  for (let t = 0; t < 120; t += 0.2) {
    const batch = sim.tickMission(mission, 0.2, alive);
    alive += batch.length;
    spawned.push(...batch);
    assert.ok(alive <= sim.DIFFICULTIES.normal.maxHostiles + 1);
  }
  assert.equal(spawned.length, 5, 'cap of 5 holds the sixth threat back');
  assert.equal(mission.status, 'running');
  for (const s of spawned) assert.ok(Math.abs(s.x) < sim.ARENA_HALF && Math.abs(s.z) < sim.ARENA_HALF);
});

test('three waves with a pause between them, then the floor is secured', () => {
  const mission = sim.createMission('easy');
  const started = {};   // wave -> mission time it began
  const cleared = {};   // wave -> mission time its last threat fell
  let total = 0;
  let expectedScore = 0;
  for (let t = 0; t < 600 && mission.status === 'running'; t += 0.2) {
    const wave = mission.wave;
    const batch = sim.tickMission(mission, 0.2, 0);
    started[mission.wave] ??= mission.time;
    total += batch.length;
    for (const s of batch) expectedScore += sim.recordKill(mission, s.type); // contained on arrival
    if (!mission.spawnQueue.length && mission.spawnedThisWave > 0) cleared[wave] ??= mission.time;
  }
  assert.equal(mission.status, 'won');
  assert.equal(mission.wave, 3);
  assert.equal(total, 4 + 6 + 5);
  assert.equal(mission.kills, 15);
  assert.equal(mission.score, expectedScore + 1000, 'core bonus is ten per point of Core integrity');
  for (const wave of [2, 3]) {
    const pause = started[wave] - cleared[wave - 1];
    assert.ok(pause >= 10 && pause < 10.6, `Easy pauses about ten seconds before wave ${wave}, got ${pause}`);
  }
});

test('Data Vault comes online in wave 2 and Recovery in wave 3', () => {
  const mission = sim.createMission('easy');
  const active = () => sim.getActiveServices(mission).map((s) => s.id);
  assert.deepEqual(active(), ['identity', 'app', 'core']);
  assert.equal(sim.useShield(mission, 'data'), false, 'dormant services cannot be shielded');
  while (mission.wave < 2) sim.tickMission(mission, 0.2, 0);
  assert.deepEqual(active(), ['identity', 'app', 'data', 'core']);
  while (mission.wave < 3) sim.tickMission(mission, 0.2, 0);
  assert.deepEqual(active(), ['identity', 'app', 'data', 'backup', 'core']);
  mission.cooldowns.blue = 0;
  assert.equal(sim.useShield(mission, 'backup'), true);
  sim.applyHit(mission, 'data', 'scout');
  assert.equal(sim.getDatacenterStatus(mission).id, 'data');
});

test('the Web Shell Anchor regenerates only after two seconds without a hit', () => {
  assert.equal(sim.regenAmount('shell', 1.9, 0.2), 0);
  assert.equal(sim.regenAmount('shell', 2, 0.2), 0);
  assert.ok(Math.abs(sim.regenAmount('shell', 2.2, 0.2) - 0.42) < 1e-9);
  assert.equal(sim.regenAmount('scout', 60, 0.2), 0);
  // Same share of health per second as the original's 6 of 170.
  assert.ok(Math.abs(sim.THREATS.shell.regenPerSecond / sim.THREATS.shell.health - 6 / 170) < 0.001);
  // The pulse clears lesser threats outright but not the anchor.
  for (const [type, threat] of Object.entries(sim.THREATS)) {
    assert.equal(threat.health <= sim.ROLES.red.pulseDamage, type !== 'shell', type);
  }
});

test('a mission is not won while threats are still alive', () => {
  const mission = sim.createMission('easy');
  run(mission, 120, 1);
  assert.equal(mission.status, 'running');
});

test('hits scale with difficulty and a dead service loses the mission', () => {
  const mission = sim.createMission('normal');
  assert.deepEqual(sim.applyHit(mission, 'identity', 'sprayer'), { absorbed: 0, dealt: 5 });
  assert.equal(mission.integrity.identity, 95);
  for (let i = 0; i < 19; i++) sim.applyHit(mission, 'identity', 'sprayer');
  assert.equal(mission.integrity.identity, 0);
  assert.equal(mission.status, 'lost');
  assert.equal(mission.lostService, 'identity');
  assert.deepEqual(sim.applyHit(mission, 'app', 'scout'), { absorbed: 0, dealt: 0 });
});

test('Aegis Field absorbs damage, exploiters leak 20%, and it expires', () => {
  const mission = sim.createMission('hard');
  assert.equal(sim.useShield(mission, 'app'), true);
  assert.equal(sim.useShield(mission, 'identity'), false, 'on cooldown');
  assert.deepEqual(sim.applyHit(mission, 'app', 'scout'), { absorbed: 7, dealt: 0 });
  const leak = sim.applyHit(mission, 'app', 'exploiter');
  assert.equal(leak.absorbed, 6);
  assert.equal(leak.dealt, 1.5);
  assert.equal(mission.shields.app.strength, 80 - 7 - 6);
  run(mission, 8.2, 1);
  assert.equal(mission.shields.app.strength, 0);
  assert.equal(sim.applyHit(mission, 'app', 'scout').dealt, 7);
  run(mission, 8, 1);
  assert.equal(sim.useShield(mission, 'identity'), true, 'cooldown is 16 seconds');
});

test('Restore Protocol repairs up to 40, caps at 100, and refuses dormant services', () => {
  const mission = sim.createMission('hard');
  for (let i = 0; i < 5; i++) sim.applyHit(mission, 'core', 'scout');
  assert.equal(mission.integrity.core, 65);
  assert.equal(sim.useRepair(mission, 'data'), false, 'Data vault is dormant in wave 1');
  assert.equal(sim.useRepair(mission, 'core'), true);
  assert.equal(mission.integrity.core, 100);
  assert.equal(mission.stats.repaired, 35);
  assert.equal(sim.useRepair(mission, 'core'), false);
});

test('Breach Pulse has a 14 second cooldown', () => {
  const mission = sim.createMission('normal');
  assert.equal(sim.usePulse(mission), true);
  assert.equal(sim.usePulse(mission), false);
  run(mission, 14.2, 1);
  assert.equal(sim.usePulse(mission), true);
});

test('support suggestions follow pressure for Blue and damage for Green', () => {
  const mission = sim.createMission('hard');
  assert.equal(sim.suggestSupportTarget(mission, 'blue', { app: 30, identity: 12 }), 'app');
  for (let i = 0; i < 4; i++) sim.applyHit(mission, 'identity', 'sprayer');
  assert.equal(sim.suggestSupportTarget(mission, 'green', { app: 30 }), 'identity');
  sim.useShield(mission, 'app');
  assert.notEqual(sim.suggestSupportTarget(mission, 'blue', { app: 30, identity: 30 }), 'app', 'already shielded');
});

test('only wave-1 services are active and datacenter health is the weakest', () => {
  const mission = sim.createMission('hard');
  assert.deepEqual(sim.getActiveServices(mission).map((s) => s.id), ['identity', 'app', 'core']);
  sim.applyHit(mission, 'app', 'scout');
  assert.deepEqual(sim.getDatacenterStatus(mission), { id: 'app', name: 'PUBLIC APP CLUSTER', health: 93 });
});

test('every block and vanilla item the script names exists in the game data', async (t) => {
  // Needs `npm ci` inside minecraft/; the repository's root test run skips it.
  const data = await import('@minecraft/vanilla-data').catch(() => null);
  if (!data) return t.skip('@minecraft/vanilla-data is not installed');
  const { MinecraftBlockTypes, MinecraftItemTypes } = data;
  const blocks = new Set(Object.values(MinecraftBlockTypes));
  const flat = Object.values(BLOCKS).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)));
  for (const id of flat) assert.ok(blocks.has(id), `unknown block ${id}`);
  const items = new Set(Object.values(MinecraftItemTypes));
  for (const id of ['minecraft:iron_sword', 'minecraft:bow', 'minecraft:arrow']) assert.ok(items.has(id), `unknown item ${id}`);
});

test('pack files are valid JSON and agree with the script on identifiers', () => {
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../packs/${p}`, import.meta.url), 'utf8'));
  const bp = read('BP/manifest.json');
  const rp = read('RP/manifest.json');
  assert.ok(bp.dependencies.some((d) => d.uuid === rp.header.uuid), 'behaviour pack depends on the resource pack');
  const ids = [...Object.keys(sim.THREATS), ...sim.SERVICES.map((s) => s.id)];
  for (const id of ids) {
    assert.equal(read(`BP/entities/${id}.json`)['minecraft:entity'].description.identifier, `glasshouse:${id}`);
    assert.equal(read(`RP/entity/${id}.entity.json`)['minecraft:client_entity'].description.identifier, `glasshouse:${id}`);
  }
  for (const [id, threat] of Object.entries(sim.THREATS)) {
    const components = read(`BP/entities/${id}.json`)['minecraft:entity'].components;
    assert.equal(components['minecraft:health'].max, threat.health, `${id} health`);
    const multiplier = components['minecraft:damage_sensor']?.triggers.damage_multiplier ?? 1;
    assert.ok(Math.abs(multiplier - (1 - (threat.armor ?? 0))) < 1e-9, `${id} armour`);
  }
  for (const id of ['pulse', 'shield', 'repair', 'playbook']) {
    assert.equal(read(`BP/items/${id}.json`)['minecraft:item'].description.identifier, `glasshouse:${id}`);
  }
  const targets = (id) => JSON.stringify(read(`BP/entities/${id}.json`)['minecraft:entity'].components['minecraft:behavior.nearest_attackable_target']);
  assert.match(targets('sprayer'), /gh_identity/);
  assert.match(targets('exploiter'), /gh_app/);
  assert.match(targets('scout'), /gh_server/);
  assert.match(targets('shell'), /gh_app/);
});
