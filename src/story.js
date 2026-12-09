const beats = {
  ready: ['BLUE / COMMS', 'Keep Caldova online', 'Their agents move at machine speed. Ours are waiting for your first call.', "Click a threat. We'll move and fire."],
  paused: ['KADJI / COMMAND', 'Time is yours', 'The floor can wait. Read the field, then choose your next move.', 'Inspect freely. Resume when ready.'],
  won: ['BLUE / COMMS', 'Still connected', 'Caldova stayed online. Its people can get back to work.', 'Read your response report.'],
  lost: ['GREEN / COMMS', 'We can learn from this', 'One service went dark. Find the turning point, then try a different response.', 'Read the debrief. Try again.'],
  budgetLost: ['KADJI / COMMAND', 'The budget ran out', 'Damage and shots share one budget. This response has reached its limit.', 'Read the debrief. Try again.'],
  budget: ['KADJI / COMMAND', 'Make each order count', 'Our health and shots share this budget. Focus fire instead of chasing every signal.', 'Mark one threat. Hold clears the mark.'],
  identityCritical: ['BLUE / COMMS', 'Keep the door open', 'Identity is close to going dark. People still need a way in.', 'Click Shield or Repair. Choose Identity to override.'],
  appCritical: ['GREEN / COMMS', 'Keep Caldova reachable', 'The public app is close to going dark. Give its people a way back.', 'Click Repair. Choose Public app to override.'],
  coreCritical: ['BLUE / COMMS', 'The network is buckling', 'The core is close to going dark. Keep the rest of Caldova connected.', 'Click Shield or Repair. Choose Core to override.'],
  boss: ['RED / COMMS', 'Cut the directing signal', 'One signal is directing the others. Break its hold on Caldova.', 'Mark the orchestrator. Swarm adds pressure.'],
  bossBypass: ['BLUE / COMMS', 'They changed the angle', 'The enemy changed its angle after your shield. Watch for pressure elsewhere.', 'Watch service health. Blue can buy time.'],
  bossRecovery: ['GREEN / COMMS', 'Recovery drew new pressure', 'The orchestrator is leaning into recovery. Keep repairs and focused fire working together.', 'Click Repair if needed. Keep Red focused.'],
  bossOpening: ['BLUE / COMMS', 'Watch the next move', 'The directing signal has shifted. Watch which service it tries next.', 'Watch service health. Click Shield to protect.'],
  shell: ['RED / COMMS', 'Pull out the anchor', "A web server is running a shell. That's their way back in.", 'Mark the anchor. Pulse bypasses its armor.'],
  foothold: ['GREEN / COMMS', 'Not their home', 'An exposed app is their way in. Cut the link before it spreads.', 'Click an app threat to focus Red.'],
  identity: ['BLUE / COMMS', 'Borrowed identities', "One common password. Every account. They're spraying the front door.", 'Click Shield. Blue picks who needs it.'],
  focused: ['RED / COMMS', 'We have your mark', 'One threat, one shared priority. We follow your lead; you can keep moving.', 'Click the floor to reposition.'],
  firstContact: ['RED / COMMS', 'You choose the priority', 'Their AI tests every opening. Your agents need one clear priority.', 'Click a threat to approach and fire.'],
  recovery: ['GREEN / COMMS', 'A little breathing room', 'People are still signing in. Check the damage before the next push.', 'Click Repair if a service needs help.'],
  finalApproach: ['BLUE / COMMS', 'Follow the pattern', "The attacks are connected. Keep Caldova online while we trace who's directing them.", 'Watch the field. Pause whenever you need.'],
  progress: ['RED / COMMS', 'Keep the pressure focused', "You've broken part of the attack. Keep the next threat from becoming a foothold.", 'Mark the next threat. Support stays one click.'],
  practiceMove: ['BLUE / PRACTICE', 'Find your feet', 'A safe floor. No mission pressure. Get comfortable moving around cover.', 'Click the floor beacon.'],
  practiceMark: ['RED / PRACTICE', 'Give us a mark', 'Point out the practice target. Kadji moves into range and Red follows your mark.', 'Click the practice target.'],
  practicePulse: ['RED / PRACTICE', 'Break the cluster', 'Grouped targets are a chance to act together. Pulse hits nearby threats.', 'Click Pulse, or press E.'],
  practiceShield: ['BLUE / PRACTICE', 'Buy a moment', 'Blue protects a destination. One click chooses automatically; a selected service overrides it.', 'Click Shield, or press 2.'],
  practiceRepair: ['GREEN / PRACTICE', 'Bring it back', 'The practice app needs repair. Green can help a service or recover some personal health.', 'Click Repair, or press 3.'],
  practiceSwarm: ['RED / PRACTICE', 'Call your backup', 'Extra hands can change the fight. Their shots still use your simulated budget.', 'Click Swarm, or press S.'],
  practicePause: ['BLUE / PRACTICE', 'Take all the time', "Pause, inspect, then resume. Looking at a threat while paused isn't an attack order.", 'Click Pause. Inspect a target. Resume.'],
  practiceReady: ['BLUE / PRACTICE', 'Your floor, your call', "Practice is complete. Caldova's mission is ready whenever you are.", 'Click Take Command.'],
};

function beat(id) {
  const [speaker, title, line, hint] = beats[id];
  return { id, speaker, title, line, hint };
}

function livingEnemies(game) {
  return (game.enemies ?? []).filter((enemy) => enemy.health == null || enemy.health > 0);
}

function criticalService(game) {
  const services = [
    { id: 'core', health: game.core },
    ...(game.assets ?? []).filter((asset) => asset.id === 'identity' || asset.id === 'app'),
  ];
  return services
    .filter((asset) => Number.isFinite(asset.health) && asset.health <= 35)
    .sort((a, b) => a.health - b.health)[0]?.id;
}

// Optional adversary: { targetId, revision, changedAt, reason }; changedAt uses game.time seconds.
// Return a stable beat ID so the controller can announce only narrative changes, not every frame.
function selectMissionBeat(game = {}) {
  if (game.status === 'won') return beat('won');
  if (game.status === 'lost') return beat(game.budget <= 0 ? 'budgetLost' : 'lost');
  if (game.status === 'paused') return beat('paused');
  if (game.mode === 'training') {
    if (game.trainingStep === 1 && game.trainingCombatPhase === 'pulse') return beat('practicePulse');
    const steps = ['practiceMove', 'practiceMark', 'practiceShield', 'practiceRepair', 'practiceSwarm', 'practicePause', 'practiceReady'];
    return beat(steps[game.trainingStep] ?? 'practiceMove');
  }
  if (game.status !== 'running') return beat('ready');

  const critical = criticalService(game);
  if (critical) return beat(`${critical}Critical`);
  if (Number.isFinite(game.budget) && game.budget <= 2500) return beat('budget');

  const enemies = livingEnemies(game);
  const boss = enemies.find((enemy) => enemy.type === 'boss');
  if (boss) {
    if (Number.isFinite(boss.spawnedAt) && game.time - boss.spawnedAt < 4) return beat('boss');
    const adversary = game.adversary;
    const recentlyChanged = adversary?.revision > 0 &&
      Number.isFinite(adversary.changedAt) && Number.isFinite(game.time) &&
      game.time >= adversary.changedAt && game.time - adversary.changedAt < 8;
    if (recentlyChanged) {
      if (adversary.reason === 'bypass-shield') return beat('bossBypass');
      if (adversary.reason === 'pressure-recovery') return beat('bossRecovery');
      if (adversary.reason === 'find-opening') return beat('bossOpening');
    }
    return beat('boss');
  }
  const marked = enemies.find((enemy) => enemy.id === game.focusTargetId);
  if (marked?.type === 'shell') return beat('shell');
  if (marked?.type === 'swarm') return beat('foothold');
  if (marked?.type === 'ioc') return beat('identity');
  if (marked) return beat('focused');
  if (enemies.some((enemy) => enemy.type === 'shell')) return beat('shell');
  if (enemies.some((enemy) => enemy.type === 'swarm')) return beat('foothold');
  if (enemies.some((enemy) => enemy.type === 'ioc')) return beat('identity');
  if (enemies.length) return beat('firstContact');
  if (game.nextWave > 0) return beat('recovery');
  if (game.wave >= 3) return beat('finalApproach');
  if (game.kills > 0) return beat('progress');
  return beat('ready');
}

export function getMissionBeat(game = {}) {
  const content = selectMissionBeat(game);
  if (game.status !== 'running' || game.mode === 'training') return content;
  const blueCooling = (game.abilityCooldowns?.blue ?? 0) > 0;
  const greenCooling = (game.abilityCooldowns?.green ?? 0) > 0;
  if (content.id === 'identity') {
    const shield = game.shields?.identity;
    if (shield?.time > 0 && shield.strength >= 40) content.hint = 'Identity shielded. Keep Red on the attacker.';
    else if (blueCooling) content.hint = 'Shield recharging. Keep Red on the attacker.';
  }
  if (content.id.endsWith('Critical') && blueCooling && greenCooling) content.hint = 'Support recharging. Focus the attacker.';
  return content;
}

export function getDebriefInsight(game = {}) {
  if (game.status === 'lost') {
    if (game.budget <= 0) return 'Your response ran out of budget. Focus one threat at a time; each fired shot costs a simulated $6.';
    const failed = (game.assets ?? []).find((asset) => asset.health <= 0);
    if (failed?.id === 'identity') return 'Identity went offline. Protect the login gateway before the volley; repair after the impact.';
    if (failed?.id === 'app') return 'The public app went offline. Break the foothold early, then give Green room to repair.';
    if (game.core <= 0) return 'The core went offline. Keep an eye on service health while Red follows your mark.';
    return 'This response ended before Caldova was safe. Pause earlier to choose what needs protection most.';
  }
  if (game.status !== 'won') return 'Your response is still unfolding. Keep Caldova connected, one decision at a time.';

  const stats = game.stats ?? {};
  const recovered = stats.repaired > 0 || stats.greenBudgetRecovered > 0;
  if (stats.shielded > 0 && recovered) return "Caldova's logins, public app, and core stayed online. You paired pressure with protection and recovery.";
  if (stats.shielded > 0) return 'Caldova stayed online. Your shields absorbed damage while Red contained the attack.';
  if (recovered) return 'Caldova stayed online. Recovery helped your response endure the attack.';
  return 'Caldova stayed online. You broke the attack before losing its logins, public app, or core.';
}
