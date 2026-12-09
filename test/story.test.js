import test from 'node:test';
import assert from 'node:assert/strict';
import { getMissionBeat, getDebriefInsight } from '../src/story.js';

function mission(overrides = {}) {
  return {
    status: 'running', mode: 'mission', wave: 1, kills: 0,
    core: 100, focusTargetId: null, nextWave: 0,
    assets: [{ id: 'identity', health: 100 }, { id: 'app', health: 100 }],
    enemies: [], stats: {}, ...overrides,
  };
}

test('narration explains the marked technique instead of asking the player to choose an unrelated target', () => {
  const game = { status: 'running', core: 100, assets: [], enemies: [{ id: 1, type: 'ioc' }, { id: 2, type: 'swarm' }], focusTargetId: 1 };
  assert.equal(getMissionBeat(game).id, 'identity');
  game.focusTargetId = 2;
  assert.equal(getMissionBeat(game).id, 'foothold');
});

test('the orchestrator gets a readable arrival before its fictional adaptation callouts', () => {
  const game = {
    status: 'running', time: 201, core: 100, assets: [],
    enemies: [{ id: 1, type: 'boss', spawnedAt: 200 }],
    adversary: { revision: 1, changedAt: 200, reason: 'bypass-shield' },
  };
  assert.equal(getMissionBeat(game).id, 'boss');
  game.time = 205;
  assert.equal(getMissionBeat(game).id, 'bossBypass');
});

test('radio acknowledges a commanded shield instead of asking players to click a cooling ability', () => {
  const game = {
    status: 'running', core: 100, assets: [],
    enemies: [{ id: 1, type: 'ioc' }], focusTargetId: 1,
    shields: { identity: { strength: 80, time: 7 } }, abilityCooldowns: { blue: 15, green: 0 },
  };
  assert.match(getMissionBeat(game).hint, /Identity shielded/);
  game.shields.identity.time = 0;
  assert.match(getMissionBeat(game).hint, /recharging/);
  game.abilityCooldowns.blue = 0;
  assert.match(getMissionBeat(game).hint, /Click Shield/);
});

test('terminal and paused states outrank combat and practice instructions', () => {
  const combat = mission({ enemies: [{ id: 1, type: 'boss', health: 100 }], core: 10 });
  assert.equal(getMissionBeat({ ...combat, status: 'won' }).id, 'won');
  assert.equal(getMissionBeat({ ...combat, status: 'lost' }).id, 'lost');
  assert.equal(getMissionBeat({ ...combat, status: 'paused', mode: 'training' }).id, 'paused');
});

test('the most damaged critical service takes priority over the orchestrator', () => {
  const game = mission({
    core: 35, enemies: [{ id: 1, type: 'boss', health: 100 }],
    assets: [{ id: 'identity', health: 12 }, { id: 'app', health: 20 }],
  });
  assert.equal(getMissionBeat(game).id, 'identityCritical');
  game.assets[0].health = 36;
  assert.equal(getMissionBeat(game).id, 'appCritical');
  game.assets[1].health = 36;
  assert.equal(getMissionBeat(game).id, 'coreCritical');
  assert.match(getMissionBeat(game).title, /datacenter/);
  game.core = 36;
  assert.equal(getMissionBeat(game).id, 'boss');
});

test('live enemies explain identity abuse, the app foothold, and orchestration in priority order', () => {
  const game = mission({ enemies: [
    { id: 1, type: 'ioc', health: 10 },
    { id: 2, type: 'swarm', health: 10 },
    { id: 3, type: 'shell', health: 10 },
    { id: 4, type: 'boss', health: 10 },
  ] });
  for (const id of ['boss', 'shell', 'foothold', 'identity']) {
    assert.equal(getMissionBeat(game).id, id);
    game.enemies.pop();
  }
  game.enemies = [{ id: 9, type: 'boss', health: 0 }];
  assert.equal(getMissionBeat(game).id, 'ready', 'removed or defeated enemies must not keep speaking');
});

test('recent fictional boss revisions get a brief response without inventing a live enemy', () => {
  const game = mission({ time: 100, enemies: [{ id: 1, type: 'boss', health: 100 }] });
  for (const [reason, id] of [['bypass-shield', 'bossBypass'], ['pressure-recovery', 'bossRecovery'], ['find-opening', 'bossOpening']]) {
    game.adversary = { targetId: 'identity', revision: 1, changedAt: 100, reason };
    assert.equal(getMissionBeat(game).id, id);
    assert.equal(getMissionBeat({ ...game, time: 107.99 }).id, id);
    assert.equal(getMissionBeat({ ...game, time: 108 }).id, 'boss', 'adaptation callouts expire after eight game seconds');
    assert.equal(getMissionBeat({ ...game, time: 99 }).id, 'boss', 'future revisions must not announce early');
    assert.equal(getMissionBeat({ ...game, enemies: [] }).id, 'ready', 'stale adversary state must not invent a boss');
    game.adversary.revision = 0;
    assert.equal(getMissionBeat(game).id, 'boss');
  }
  game.adversary = { revision: 1, changedAt: 100, reason: 'unrecognized' };
  assert.equal(getMissionBeat(game).id, 'boss');
  assert.equal(getMissionBeat({ ...game, adversary: { revision: 1, reason: 'bypass-shield' } }).id, 'boss');
  assert.equal(getMissionBeat(mission({ adversary: null })).id, 'ready');
});

test('a live mark is acknowledged; stale marks and empty waves get actionable transitions', () => {
  const game = mission({ enemies: [{ id: 7, type: 'ttp', health: 10 }], focusTargetId: 7, nextWave: 5 });
  assert.equal(getMissionBeat(game).id, 'focused');
  game.focusTargetId = 99;
  assert.equal(getMissionBeat(game).id, 'firstContact');
  game.enemies = [];
  assert.equal(getMissionBeat(game).id, 'recovery');
  game.nextWave = 0;
  game.wave = 3;
  assert.equal(getMissionBeat(game).id, 'finalApproach');
  game.wave = 2;
  game.kills = 4;
  assert.equal(getMissionBeat(game).id, 'progress');
});

test('guided training follows its step and pulse substep without requiring a live mission', () => {
  const steps = ['practiceMove', 'practiceMark', 'practiceShield', 'practiceRepair', 'practiceSwarm', 'practicePause', 'practiceReady'];
  for (const [trainingStep, id] of steps.entries()) {
    assert.equal(getMissionBeat(mission({ mode: 'training', trainingStep, core: 1 })).id, id);
  }
  assert.equal(getMissionBeat(mission({ mode: 'training', trainingStep: 1, trainingCombatPhase: 'pulse' })).id, 'practicePulse');
  assert.equal(getMissionBeat(mission({ mode: 'training', trainingStep: 99 })).id, 'practiceMove');
  assert.match(getMissionBeat(mission({ mode: 'training', trainingStep: 4 })).hint, /press 1/);
});

test('training acknowledges the Identity shield and teaches paused inspection before Resume', () => {
  const game = mission({
    mode: 'training', trainingStep: 2,
    teamOrders: { blue: { targetId: 'identity', time: 8 } },
    shields: { identity: { strength: 80, time: 8 } },
  });
  assert.equal(getMissionBeat(game).id, 'practiceShielded');
  assert.match(getMissionBeat(game).line, /intercept/);
  game.teamOrders.blue.targetId = 'core';
  assert.equal(getMissionBeat(game).id, 'practiceShield');
  game.teamOrders.blue.targetId = 'identity';
  game.shields.identity.time = 0;
  assert.equal(getMissionBeat(game).id, 'practiceShield');
  game.trainingStep = 5;
  assert.equal(getMissionBeat(game).hint, 'Click Pause.');
  game.status = 'paused';
  assert.match(getMissionBeat(game).hint, /inspect its label/);
  game.trainingInspected = true;
  assert.equal(getMissionBeat(game).hint, 'Click Resume.');
});

test('narrative selection is deterministic, read-only, concise, and safe before initialization', () => {
  const game = mission({ enemies: [{ id: 1, type: 'ioc', health: 10 }] });
  const snapshot = structuredClone(game);
  const first = getMissionBeat(game);
  assert.deepEqual(getMissionBeat(game), first);
  first.line = 'Caller mutation';
  assert.notEqual(getMissionBeat(game).line, first.line);
  getDebriefInsight(game);
  assert.deepEqual(game, snapshot);
  assert.equal(getMissionBeat().id, 'ready');
  assert.equal(typeof getDebriefInsight(), 'string');

  const scenarios = [
    {}, ...['paused', 'won', 'lost'].map((status) => mission({ status })),
    ...['identity', 'app'].map((id) => mission({ assets: [{ id, health: 10 }] })),
    mission({ core: 10 }), mission({ nextWave: 1 }), mission({ wave: 3 }),
    mission({ kills: 1 }), mission({ enemies: [{ id: 1, type: 'ttp' }] }),
    mission({ enemies: [{ id: 1, type: 'ttp' }], focusTargetId: 1 }),
    ...['ioc', 'swarm', 'shell', 'boss'].map((type) => mission({ enemies: [{ id: 1, type }] })),
    ...['bypass-shield', 'pressure-recovery', 'find-opening'].map((reason) => mission({
      enemies: [{ id: 1, type: 'boss', health: 100 }], time: 100,
      adversary: { targetId: 'identity', revision: 1, changedAt: 100, reason },
    })),
    ...Array.from({ length: 7 }, (_, trainingStep) => mission({ mode: 'training', trainingStep })),
    mission({ mode: 'training', trainingStep: 1, trainingCombatPhase: 'pulse' }),
    mission({
      mode: 'training', trainingStep: 2,
      teamOrders: { blue: { targetId: 'identity', time: 8 } },
      shields: { identity: { strength: 80, time: 8 } },
    }),
    ...[false, true].map((trainingInspected) => mission({
      mode: 'training', trainingStep: 5, status: 'paused', trainingInspected,
    })),
  ];
  for (const scenario of scenarios) {
    const narrative = getMissionBeat(scenario);
    for (const [field, limit] of [['title', 6], ['line', 18], ['hint', 9]]) {
      assert.ok(narrative[field].trim().split(/\s+/).length <= limit, `${narrative.id}.${field} exceeds ${limit} words`);
    }
  }
});

test('debrief identifies what failed without claiming a successful defense', () => {
  assert.match(getDebriefInsight(mission({ status: 'lost', assets: [{ id: 'identity', health: 0 }] })), /Identity went offline/);
  assert.match(getDebriefInsight(mission({ status: 'lost', assets: [{ id: 'app', health: 0 }] })), /app went offline/);
  assert.match(getDebriefInsight(mission({ status: 'lost', core: 0 })), /core went offline/);
  assert.match(getDebriefInsight(mission({ status: 'lost' })), /ended before/);
  assert.match(getDebriefInsight(mission()), /still unfolding/);
});

test('a win only credits support actions that actually changed health or blocked damage', () => {
  const won = mission({ status: 'won' });
  assert.match(getDebriefInsight(won), /logins, public app, or core/);
  assert.doesNotMatch(getDebriefInsight({ ...won, stats: { blueCommands: 8, greenCommands: 8 } }), /shields absorbed|Recovery helped/);
  assert.match(getDebriefInsight({ ...won, stats: { shielded: 1 } }), /shields absorbed/);
  assert.match(getDebriefInsight({ ...won, stats: { repaired: 1 } }), /Recovery helped/);
  assert.match(getDebriefInsight({ ...won, stats: { shielded: 1, repaired: 1 } }), /protection and recovery/);
});
