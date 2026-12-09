import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_SIZE, ROLES, THREATS, OBSTACLES,
  startGame as deployPlaybook, startTraining, TRAINING_GOAL, getTrainingInstruction,
  tickGame, fireShot, useAbility, useSwarm, selectRole, moveActor, wavePlan,
  issueMove, selectThreat, inspectThreat, clearThreatMark, selectAsset, getTargetInfo, getDatacenterStatus, getSuggestedSupportTarget, togglePause,
} from '../src/game.js';

function isolatedGame(role = 'red') {
  const game = deployPlaybook(role, 'challenge');
  game.allies = [];
  for (const shield of Object.values(game.shields)) { shield.strength = 0; shield.time = 0; }
  game.autoAttack = false;
  return game;
}
function advance(game, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.05) tickGame(game, 0.05);
}
function enemy(type, id, x = 5, z = 5) {
  return { type, id, x, z, health: THREATS[type].health, attackTimer: 0, phase: 0 };
}
function holdSpawns(game) { game.spawnTimer = 1000; }

test('all phases spawn completely and award the victory bonus only once', () => {
  const game = isolatedGame();
  let neutralized = 0;
  for (let step = 0; step < 1000 && game.status === 'running'; step++) {
    tickGame(game, 0.05);
    for (const threat of [...game.enemies]) {
      while (game.enemies.includes(threat)) {
        game.heat = 0; game.overheated = false; game.fireCooldown = 0;
        fireShot(game, threat.id);
      }
      neutralized++;
    }
  }
  assert.equal(game.status, 'won');
  assert.equal(neutralized, [1, 2, 3].flatMap(wavePlan).length);
  const expected = [1, 2, 3].flatMap(wavePlan).reduce((sum, type) => sum + THREATS[type].score, 1000);
  assert.equal(game.score, expected);
  tickGame(game, 1);
  assert.equal(game.score, expected);
  assert.ok(game.shotsFired > 0);
  assert.ok(!game.stats.ttps.includes(THREATS.boss.ttp), 'The actor proxy must not be reported as a simulated attachment attack');
});

test('shots count successful fire including misses, preserve integrity, and obey cooldown and heat lockout', () => {
  const game = isolatedGame();
  holdSpawns(game);
  const integrity = [game.core, ...game.assets.map((asset) => asset.health)];
  assert.equal(fireShot(game).fired, true);
  assert.equal(game.shotsFired, 1);
  assert.equal(fireShot(game).fired, false);
  tickGame(game, 0.2);
  fireShot(game);
  assert.equal(game.shotsFired, 2);
  game.fireCooldown = 0; game.heat = 90;
  fireShot(game);
  assert.equal(game.overheated, true);
  assert.equal(game.shotsFired, 3);
  assert.equal(fireShot(game).fired, false);
  assert.equal(game.shotsFired, 3);
  advance(game, 3.1);
  assert.equal(game.overheated, false);
  assert.deepEqual([game.core, ...game.assets.map((asset) => asset.health)], integrity);
  assert.deepEqual(game.damageEvents, []);
});

test('datacenter health is the weakest critical integrity, with the core winning ties', () => {
  const game = isolatedGame();
  assert.deepEqual(getDatacenterStatus(game), { health: 100, id: 'core', name: 'NETWORK CORE' });
  game.assets[0].health = 46;
  assert.deepEqual(getDatacenterStatus(game), { health: 46, id: 'identity', name: 'IDENTITY GATEWAY' });
  game.assets[1].health = 12;
  assert.deepEqual(getDatacenterStatus(game), { health: 12, id: 'app', name: 'PUBLIC APP CLUSTER' });
  game.core = 12;
  assert.equal(getDatacenterStatus(game).id, 'core');
  game.assets[0].health = 0;
  assert.equal(getDatacenterStatus(game).health, 0);
});

test('weapon fire does not consume even the last integrity point', () => {
  const game = isolatedGame();
  holdSpawns(game);
  game.core = 1;
  game.assets.forEach((asset) => { asset.health = 1; });
  for (let shot = 0; shot < 100; shot++) {
    game.fireCooldown = game.heat = 0;
    game.overheated = false;
    assert.equal(fireShot(game).fired, true);
  }
  tickGame(game, 0.05);
  assert.equal(game.shotsFired, 100);
  assert.equal(game.status, 'running');
  assert.equal(game.core, 1);
  assert.deepEqual(game.assets.map((asset) => asset.health), [1, 1]);
});

test('Red pulse is local, bypasses armor, and has an independent persistent cooldown', () => {
  const game = isolatedGame();
  game.player = { x: 0, z: 10, yaw: 0, pitch: 0 };
  game.enemies = [enemy('ttp', 80, 2, 10), enemy('ttp', 81, -20, -20), enemy('shell', 82, 5, 10)];
  useAbility(game);
  assert.equal(game.kills, 1);
  assert.equal(game.enemies.find((entry) => entry.type === 'shell').health, THREATS.shell.health - 100);
  selectAsset(game, 'core');
  assert.equal(useAbility(game, 'blue'), true);
  assert.equal(useAbility(game, 'green'), true);
  assert.equal(game.role, 'red');
  assert.equal(useAbility(game, 'red'), false);
  assert.equal(game.abilityCooldowns.red, ROLES.red.cooldown);
  assert.throws(() => selectRole(game, 'invalid'), /Unknown agent role/);
});

test('Blue protects only the chosen asset and Green repairs only its chosen destination', () => {
  const game = isolatedGame();
  game.spawnQueue = [];
  game.core = 50;
  game.assets.forEach((asset) => { asset.health = 50; });
  selectAsset(game, 'identity');
  useAbility(game, 'blue');
  game.enemies = [enemy('ioc', 80, -8, -10), enemy('swarm', 81, 8, -10)];
  tickGame(game, 0.05);
  assert.equal(game.assets[0].health, 50);
  assert.equal(game.shields.identity.strength, 70);
  assert.equal(game.assets[1].health, 44);
  assert.equal(game.shields.app.strength, 0);
  assert.deepEqual(game.shieldEvents, [{ targetId: 'identity', amount: 10 }]);
  assert.deepEqual(game.damageEvents, [{ targetId: 'app', amount: 6 }]);
  selectAsset(game, 'app');
  useAbility(game, 'green');
  assert.equal(game.assets[1].health, 84);
  assert.equal(game.assets[0].health, 50);
  assert.equal(game.core, 50);
  assert.equal(game.stats.repaired, 40);
});

test('support requires an explicit destination and never consumes cooldown on a missing target', () => {
  const game = isolatedGame();
  assert.equal(useAbility(game, 'blue'), false);
  assert.match(game.events[0].text, /SELECT A DESTINATION/);
  assert.equal(game.abilityCooldowns.blue, 0);
  assert.equal(useAbility(game, 'green'), false);
  assert.equal(game.abilityCooldowns.green, 0);
});

test('support excludes the CISO and repair records only actual integrity restored', () => {
  const game = isolatedGame();
  assert.deepEqual(Object.keys(game.shields).sort(), ['app', 'core', 'identity']);
  assert.throws(() => selectAsset(game, 'player'), /Unknown asset/);
  assert.throws(() => getTargetInfo(game, 'player'), /Unknown asset/);
  for (const role of ['blue', 'green']) {
    assert.throws(() => useAbility(game, role, 'player'), /Unknown asset/);
    assert.equal(game.abilityCooldowns[role], 0);
  }
  game.core = 90;
  game.assets.forEach((asset) => { asset.health = 50; });
  useAbility(game, 'green', 'core');
  assert.equal(game.core, 100);
  assert.equal(game.stats.repaired, 10);
  assert.deepEqual(game.assets.map((asset) => asset.health), [50, 50]);
  game.abilityCooldowns.green = 0;
  useAbility(game, 'green', 'core');
  assert.equal(game.stats.repaired, 10);
});

test('damage events report only actual unabsorbed integrity loss at the attacked destination each tick', () => {
  const game = isolatedGame();
  game.spawnQueue = [];
  game.shields.identity = { strength: 5, time: 5 };
  game.shields.core = { strength: 80, time: 8 };
  game.enemies = [enemy('ioc', 80, -8, -10)];
  Object.assign(game.player, { x: -8, z: -11 });
  tickGame(game, 0.05);
  assert.equal(game.enemies[0].targetId, 'identity', 'Nearby Kadji never redirects an attack onto herself');
  assert.equal(game.shields.identity.strength, 0);
  assert.equal(getTargetInfo(game, 'identity').health, 95);
  assert.equal(game.shields.core.strength, 80);
  assert.deepEqual(game.damageEvents, [{ targetId: 'identity', amount: 5 }]);
  assert.deepEqual(game.shieldEvents, [{ targetId: 'identity', amount: 5 }]);
  tickGame(game, 0.05);
  assert.deepEqual(game.damageEvents, []);
  getTargetInfo(game, 'identity').health = 3;
  game.enemies[0].attackTimer = 0;
  tickGame(game, 0.05);
  assert.deepEqual(game.damageEvents, [{ targetId: 'identity', amount: 3 }]);
  assert.equal(getDatacenterStatus(game).health, 0);
  assert.equal(game.status, 'lost');
});

test('one-click support protects the pressured destination and repairs the worst damage without changing Red focus', () => {
  const game = isolatedGame();
  holdSpawns(game);
  const attacker = enemy('ioc', 80, -8, -16);
  attacker.targetId = 'identity';
  attacker.attacking = true;
  game.enemies = [attacker];
  selectThreat(game, 80);
  assert.equal(getSuggestedSupportTarget(game, 'blue'), 'identity');
  useAbility(game, 'blue', getSuggestedSupportTarget(game, 'blue'));
  assert.equal(game.shields.identity.strength, 80);
  assert.equal(game.shields.app.strength, 0);
  getTargetInfo(game, 'app').health = 28;
  assert.equal(getSuggestedSupportTarget(game, 'green'), 'app');
  useAbility(game, 'green', getSuggestedSupportTarget(game, 'green'));
  assert.equal(getTargetInfo(game, 'app').health, 68);
  assert.equal(game.focusTargetId, 80);
  assert.equal(game.selectedEnemyId, 80);
  assert.equal(game.selectedAssetId, null);
  game.core = 10;
  assert.equal(getSuggestedSupportTarget(game, 'green'), 'core');
});

test('the fictional boss redirects away from commanded shields and adaptation freezes when paused', () => {
  const game = isolatedGame();
  holdSpawns(game);
  game.enemies = [enemy('boss', 80, 0, -14)];
  useAbility(game, 'blue', 'identity');
  tickGame(game, 0.05);
  assert.equal(game.adversary.targetId, 'app');
  assert.equal(game.enemies[0].targetId, 'app');
  assert.equal(game.adversary.reason, 'bypass-shield');
  game.abilityCooldowns.blue = 0;
  useAbility(game, 'blue', 'app');
  advance(game, 6.1);
  assert.equal(game.adversary.targetId, 'core');
  assert.equal(game.enemies[0].targetId, 'core');
  assert.ok(game.adversary.revision >= 2);
  togglePause(game);
  const snapshot = structuredClone(game);
  advance(game, 10);
  assert.deepEqual(game, snapshot);
});

test('standing Red agents guard all sides of Kadji rather than bunching into a swarm-sized arc', () => {
  const game = deployPlaybook();
  holdSpawns(game);
  advance(game, 2);
  const guards = game.allies.filter((ally) => ally.role === 'red' && !ally.temporary);
  assert.ok(guards.some((ally) => ally.x < game.player.x - 2));
  assert.ok(guards.some((ally) => ally.x > game.player.x + 2));
  assert.ok(guards.some((ally) => ally.z < game.player.z - 2));
  assert.ok(guards.some((ally) => ally.z > game.player.z + 2));
  assert.equal(game.shotsFired, 0);
  const anchors = ['core', 'identity', 'app'].map((id) => getTargetInfo(game, id));
  for (const action of game.swarmActions.filter((action) => action.role !== 'red')) {
    assert.ok(anchors.some((anchor) => anchor.x === action.to.x && anchor.z === action.to.z));
  }
});

test('permanent Red allies hold fire until marked; inspecting while paused is not an attack order', () => {
  const game = deployPlaybook();
  holdSpawns(game);
  game.enemies = [enemy('boss', 80, 4.5, 8)];
  advance(game, 1);
  assert.equal(game.shotsFired, 0);
  togglePause(game);
  inspectThreat(game, 80);
  assert.equal(game.selectedEnemyId, 80);
  assert.equal(game.focusTargetId, null);
  assert.equal(game.chaseTargetId, null);
  const time = game.time;
  advance(game, 5);
  assert.equal(game.time, time);
  selectThreat(game, 80);
  assert.equal(game.focusTargetId, 80);
  assert.equal(game.time, time);
  togglePause(game);
  advance(game, 1);
  assert.ok(game.shotsFired > 0);
  assert.ok(game.enemies[0].health < THREATS.boss.health);
});

test('Red hold stops standing team fire, preserves a manual retreat, and leaves swarms autonomous', () => {
  const game = deployPlaybook();
  holdSpawns(game);
  game.enemies = [enemy('boss', 80, 4.5, 8)];
  selectThreat(game, 80);
  advance(game, 0.5);
  assert.ok(game.shotsFired > 0);
  clearThreatMark(game);
  assert.equal(game.focusTargetId, null);
  assert.equal(game.chaseTargetId, null);
  assert.deepEqual(game.movePath, []);
  const shots = game.shotsFired;
  advance(game, 0.5);
  assert.equal(game.shotsFired, shots);
  selectThreat(game, 80);
  issueMove(game, 2, 15);
  const retreat = structuredClone(game.movePath);
  togglePause(game);
  clearThreatMark(game);
  assert.deepEqual(game.movePath, retreat);
  assert.deepEqual(game.moveTarget, { x: 2, z: 15 });
  togglePause(game);
  useSwarm(game);
  advance(game, 0.5);
  assert.ok(game.shotsFired > shots);
  assert.equal(game.focusTargetId, null);
});

test('a marked threat is approached and auto-attacked, and fire stops after containment', () => {
  const game = isolatedGame();
  holdSpawns(game);
  game.enemies = [enemy('ioc', 80, 4.5, -15)];
  selectThreat(game, 80);
  advance(game, 10);
  assert.equal(game.enemies.length, 0);
  assert.equal(game.focusTargetId, null);
  assert.equal(game.stats.playerKills, 1);
  assert.ok(game.player.z < 15);
  assert.ok(game.shotsFired > 0);
});

test('swarms deploy 24 safe matching agents, expire, and cannot bypass their cooldown', () => {
  for (const role of ['red', 'blue', 'green']) {
    const game = isolatedGame(role);
    holdSpawns(game);
    game.player.x = game.player.z = ARENA_SIZE - 0.6;
    selectAsset(game, 'core');
    assert.equal(useSwarm(game), true);
    assert.equal(game.allies.length, 24);
    for (const ally of game.allies) {
      assert.equal(ally.role, role);
      assert.ok(Math.abs(ally.x) <= ARENA_SIZE - 0.32 && Math.abs(ally.z) <= ARENA_SIZE - 0.32);
      assert.ok(!OBSTACLES.some((box) => Math.abs(ally.x - box.x) < box.width / 2 + 0.32 && Math.abs(ally.z - box.z) < box.depth / 2 + 0.32));
    }
    assert.equal(useSwarm(game), false);
    game.status = 'paused';
    const snapshot = structuredClone(game);
    advance(game, 2);
    assert.deepEqual(game, snapshot);
    game.status = 'running';
    advance(game, 8.1);
    assert.equal(game.allies.length, 0);
    assert.equal(useSwarm(game), false);
  }
});

test('temporary Red swarms fire autonomously without harming critical services at low integrity', () => {
  const game = isolatedGame();
  game.spawnQueue = [];
  game.core = 1;
  game.assets.forEach((asset) => { asset.health = 1; });
  game.enemies = [enemy('boss', 80, 0, 9)];
  useSwarm(game);
  tickGame(game, 0.1);
  assert.ok(game.enemies[0].health < THREATS.boss.health);
  assert.ok(game.shotsFired > 0);
  assert.equal(game.shotsFired, game.swarmActions.length);
  assert.equal(game.core, 1);
  assert.deepEqual(game.assets.map((asset) => asset.health), [1, 1]);
  assert.equal(game.status, 'running');
});

test('Red swarm respects cover and friendly agents spread out', () => {
  const game = isolatedGame();
  game.spawnQueue = [];
  game.enemies = [enemy('ioc', 80, -8, -12)];
  useSwarm(game);
  game.allies = [game.allies[0]];
  Object.assign(game.allies[0], { x: -8, z: -2, actionTimer: 0 });
  tickGame(game, 0.05);
  assert.equal(game.shotsFired, 0);
  game.enemies[0].z = 0;
  tickGame(game, 0.05);
  assert.equal(game.shotsFired, 1);
  const stacked = isolatedGame();
  stacked.spawnQueue = [];
  stacked.enemies = [enemy('boss', 80, 0, 9)];
  useSwarm(stacked);
  stacked.allies.forEach((ally) => Object.assign(ally, { x: 3, z: 15 }));
  advance(stacked, 0.5);
  assert.equal(new Set(stacked.allies.map((ally) => `${ally.x.toFixed(1)},${ally.z.toFixed(1)}`)).size, 24);
});

test('depletion of any critical service ends the mission at zero datacenter health', () => {
  for (const target of ['core', 'identity', 'app']) {
    const game = isolatedGame();
    game.spawnQueue = [];
    if (target === 'core') { game.core = 1; game.enemies = [enemy('ttp', 80, 0, -3)]; }
    if (target === 'identity') { game.assets[0].health = 1; game.enemies = [enemy('ioc', 80, -8, -10)]; }
    if (target === 'app') { game.assets[1].health = 1; game.enemies = [enemy('swarm', 80, 8, -10)]; }
    tickGame(game, 0.05);
    assert.equal(game.status, 'lost', target);
    assert.equal(getDatacenterStatus(game).health, 0);
    assert.equal(getDatacenterStatus(game).id, target);
    assert.ok(game.core >= 0 && game.assets.every((asset) => asset.health >= 0));
  }
});

test('standing Green agents cannot revive an already failed critical service', () => {
  const game = deployPlaybook();
  game.core = 0;
  tickGame(game, 0.05);
  assert.equal(game.status, 'lost');
  assert.equal(game.core, 0);
  assert.equal(game.stats.repaired, 0);
});

test('movement slides along cover, stays in bounds, and routes clicks around racks', () => {
  const actor = { x: ARENA_SIZE - 0.6, z: 10 };
  moveActor(actor, 0.2, 1);
  assert.equal(actor.x, ARENA_SIZE - 0.6);
  assert.equal(actor.z, 11);
  const game = isolatedGame();
  holdSpawns(game);
  Object.assign(game.player, { x: -8, z: -2 });
  assert.equal(issueMove(game, -8, -12), true);
  for (let step = 0; step < 100; step++) {
    tickGame(game, 0.05);
    assert.ok(!OBSTACLES.some((box) => Math.abs(game.player.x - box.x) < box.width / 2 + 0.54 && Math.abs(game.player.z - box.z) < box.depth / 2 + 0.54));
  }
  assert.ok(Math.hypot(game.player.x + 8, game.player.z + 12) < 0.1);
  assert.equal(issueMove(game, -8, -7), false);
  assert.match(game.events[0].text, /ROUTE BLOCKED/);
});

test('credential bursts, persistent shell armor, and exploiter shield penetration remain distinct', () => {
  const sprayer = isolatedGame();
  sprayer.spawnQueue = [];
  sprayer.enemies = [enemy('ioc', 80, -8, -10)];
  advance(sprayer, 0.9);
  assert.equal(getTargetInfo(sprayer, 'identity').health, 70);
  const shell = isolatedGame();
  shell.spawnQueue = [];
  shell.enemies = [enemy('shell', 80, 0, -15)];
  fireShot(shell, 80);
  const damaged = shell.enemies[0].health;
  assert.ok(Math.abs(THREATS.shell.health - damaged - 29 * 0.6) < 0.00001);
  advance(shell, 1.9);
  assert.equal(shell.enemies[0].health, damaged);
  advance(shell, 1);
  assert.ok(shell.enemies[0].health > damaged);
  const exploiter = isolatedGame();
  exploiter.spawnQueue = [];
  exploiter.shields.app = { strength: 100, time: 5 };
  exploiter.enemies = [enemy('swarm', 80, 8, -10)];
  tickGame(exploiter, 0.05);
  assert.ok(Math.abs(exploiter.assets[1].health - 98.8) < 0.00001);
  assert.ok(Math.abs(exploiter.shields.app.strength - 95.2) < 0.00001);
});

test('the playbook retains permanent role teams when a temporary swarm leaves', () => {
  const game = deployPlaybook();
  holdSpawns(game);
  for (const role of ['red', 'blue', 'green']) assert.equal(game.allies.filter((ally) => ally.role === role).length, 4);
  const ids = game.allies.map((ally) => ally.id);
  useSwarm(game);
  assert.equal(game.allies.length, 36);
  advance(game, 8.1);
  assert.deepEqual(game.allies.map((ally) => ally.id), ids);
});

test('the guided opening creates simultaneous pressure on two different assets', () => {
  const game = deployPlaybook();
  advance(game, 4.1);
  assert.equal(game.enemies.length, 2);
  assert.deepEqual(game.enemies.map((entry) => THREATS[entry.type].targetAsset).sort(), ['app', 'identity']);
  assert.ok(game.enemies[0].x < 0 && game.enemies[1].x > 0);
});

test('an unattended guided operation cannot clear itself', () => {
  const game = deployPlaybook();
  advance(game, 120);
  assert.equal(game.status, 'lost');
  assert.equal(game.kills, 0);
  assert.equal(game.shotsFired, 0);
});

test('training demonstrates Pulse, a real shield interception, targeted repair, swarm kills, and inspection', () => {
  const game = startTraining();
  advance(game, 10);
  assert.equal(getDatacenterStatus(game).health, 100);
  issueMove(game, TRAINING_GOAL.x, TRAINING_GOAL.z);
  advance(game, 1.2);
  selectThreat(game, 1);
  advance(game, 1);
  assert.equal(game.trainingCombatPhase, 'pulse');
  assert.equal(game.enemies.length, 3);
  assert.match(getTrainingInstruction(game).title, /cluster/);
  useAbility(game, 'red');
  tickGame(game, 0.05);
  assert.equal(game.trainingStep, 2);
  assert.equal(game.stats.playerKills, 4);
  selectAsset(game, 'core');
  useAbility(game, 'blue');
  advance(game, 4.1);
  assert.equal(game.trainingStep, 2, 'Shielding the wrong destination must not complete the drill');
  assert.ok(getTargetInfo(game, 'identity').health < 100);
  selectAsset(game, 'identity');
  useAbility(game, 'blue');
  assert.match(getTrainingInstruction(game).title, /Identity shielded/);
  advance(game, 0.1);
  assert.equal(game.trainingStep, 2, 'The command must wait for actual interception');
  advance(game, 3.9);
  assert.equal(game.trainingStep, 3);
  assert.ok(game.stats.shielded > 0);
  assert.equal(getTargetInfo(game, 'app').health, 64);
  selectAsset(game, 'app');
  useAbility(game, 'green');
  assert.equal(game.trainingStep, 4);
  assert.equal(getTargetInfo(game, 'app').health, 100);
  assert.equal(game.stats.repaired, 36);
  assert.equal(game.enemies.length, 5);
  const before = game.shotsFired;
  useSwarm(game);
  assert.equal(game.trainingStep, 4, 'Arrival alone is not the swarm payoff');
  advance(game, 5);
  assert.equal(game.trainingStep, 5);
  assert.equal(game.stats.swarmKills, 5);
  assert.ok(game.shotsFired > before);
  togglePause(game); togglePause(game);
  assert.equal(game.trainingStep, 5, 'Pause must include an inspection');
  togglePause(game);
  assert.match(getTrainingInstruction(game).text, /inspect its label/);
  const snapshot = structuredClone(game);
  advance(game, 10);
  assert.deepEqual(game, snapshot);
  inspectThreat(game, game.enemies[0].id);
  assert.equal(game.focusTargetId, null);
  assert.equal(getTrainingInstruction(game).text, 'Click Resume.');
  togglePause(game);
  assert.equal(game.trainingStep, 6);
  const fresh = deployPlaybook();
  assert.equal(getDatacenterStatus(fresh).health, 100);
  assert.equal(fresh.shotsFired, 0);
});

test('directed play can still win the guided operation with local shielding and repair choices', () => {
  const game = deployPlaybook();
  for (let step = 0; step < 7200 && game.status === 'running'; step++) {
    if (!game.enemies.some((entry) => entry.id === game.focusTargetId) && game.enemies.length) {
      const priority = [...game.enemies].sort((a, b) => THREATS[b.type].score - THREATS[a.type].score)[0];
      selectThreat(game, priority.id);
    }
    const threatened = game.enemies.map((entry) => getTargetInfo(game, entry.targetId ?? THREATS[entry.type].targetAsset ?? 'core'))
      .sort((a, b) => a.health - b.health)[0];
    if (threatened && game.shields[threatened.id].strength < 20 && game.abilityCooldowns.blue === 0) {
      selectAsset(game, threatened.id); useAbility(game, 'blue');
    }
    const damaged = ['core', 'identity', 'app'].map((id) => getTargetInfo(game, id)).sort((a, b) => a.health - b.health)[0];
    if (game.abilityCooldowns.green === 0 && damaged.health < 75) {
      selectAsset(game, damaged.id); useAbility(game, 'green');
    }
    if (game.enemies.some((entry) => Math.hypot(entry.x - game.player.x, entry.z - game.player.z) < 14)) useAbility(game, 'red');
    if (game.enemies.some((entry) => entry.type === 'boss') || (game.wave > 1 && game.enemies.length > 1)) useSwarm(game);
    tickGame(game, 0.05);
  }
  assert.equal(game.status, 'won', JSON.stringify({ time: game.time, core: game.core, assets: game.assets.map((asset) => asset.health), remaining: game.enemies }));
  assert.ok(game.time <= 300, `Guided operation took ${game.time.toFixed(1)} seconds`);
  assert.ok(game.stats.playerKills > 0);
  assert.ok(getDatacenterStatus(game).health > 0);
});
