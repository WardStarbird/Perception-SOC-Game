const beats = {
  ready: ['BLUE / COMMS', 'Keep Caldova online', 'Their agents move at machine speed. Ours are waiting for your first call.', "Click a threat. We'll move and fire."],
  paused: ['KADJI / COMMAND', 'Time is yours', 'The floor can wait. Read the field, then choose your next move.', 'Inspect freely. Resume when ready.'],
  won: ['BLUE / COMMS', 'Still connected', 'Caldova stayed online. Its people can get back to work.', 'Read your response report.'],
  lost: ['GREEN / COMMS', 'We can learn from this', 'One service went dark. Find the turning point, then try a different response.', 'Read the debrief. Try again.'],
  identityCritical: ['BLUE / COMMS', 'Keep the door open', 'Identity is close to going dark. People still need a way in.', 'Click Shield or Repair. Choose Identity to override.'],
  appCritical: ['GREEN / COMMS', 'Keep Caldova reachable', 'The public app is close to going dark. Give its people a way back.', 'Click Repair. Choose Public app to override.'],
  coreCritical: ['BLUE / COMMS', 'The datacenter is buckling', 'The core is close to going dark. Keep the rest of Caldova connected.', 'Click Shield or Repair. Choose Core to override.'],
  dataCritical: ['GREEN / COMMS', 'Protect the data', 'The data vault needs help. Keep its signal online.', 'Choose Data vault. Click Shield or Repair.'],
  backupCritical: ['GREEN / COMMS', 'Keep recovery ready', 'The recovery server is under pressure. Do not lose the way back.', 'Choose Recovery. Click Shield or Repair.'],
  floorSecured: ['BLUE / COMMS', 'Follow the signal', 'All four servers and the Core are online. Onyx has retreated to another chamber.', 'Enter the duel chamber.'],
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
  practiceShield: ['BLUE / PRACTICE', 'Buy a moment', 'Blue can protect Identity from the incoming volley. Give the shield order first.', 'Click Shield, or press 2.'],
  practiceShielded: ['BLUE / PRACTICE', 'Identity shielded', 'Your shield is ready. Watch it intercept the incoming volley.', 'Watch Identity.'],
  practiceRepair: ['GREEN / PRACTICE', 'Bring it back', 'The practice app needs repair. Green restores integrity to one chosen service.', 'Click Repair, or press 3.'],
  practiceSwarm: ['RED / PRACTICE', 'Call your backup', 'Extra hands can change the fight. Your swarm will contain five practice threats.', 'Click Swarm, or press 1.'],
  practicePause: ['BLUE / PRACTICE', 'Take all the time', 'Pause the floor before reading the next threat.', 'Click Pause.'],
  practiceInspect: ['BLUE / PRACTICE', 'Read the scout', "Time is stopped. Inspecting its label won't order an attack.", 'Click the scout to inspect its label.'],
  practiceResume: ['BLUE / PRACTICE', 'Your next move', 'You inspected the threat without advancing the fight. Continue when ready.', 'Click Resume.'],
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
    ...(game.chamber === 'duel' ? [] : game.assets ?? []).filter((asset) => (asset.activeWave ?? 1) <= Math.max(1, game.wave ?? 1)),
  ];
  return services
    .filter((asset) => Number.isFinite(asset.health) && asset.health <= 35)
    .sort((a, b) => a.health - b.health)[0]?.id;
}

// Optional adversary: { targetId, revision, changedAt, reason }; changedAt uses game.time seconds.
// Return a stable beat ID so the controller can announce only narrative changes, not every frame.
function selectMissionBeat(game = {}) {
  if (game.status === 'won') return beat('won');
  if (game.status === 'lost') return beat('lost');
  if (game.status === 'awaiting-duel') return beat('floorSecured');
  if (game.status === 'paused') {
    if (game.mode === 'training' && game.trainingStep === 5) return beat(game.trainingInspected ? 'practiceResume' : 'practiceInspect');
    return beat('paused');
  }
  if (game.mode === 'training') {
    if (game.trainingStep === 1 && game.trainingCombatPhase === 'pulse') return beat('practicePulse');
    if (game.trainingStep === 2 && game.teamOrders?.blue?.targetId === 'identity' &&
      game.teamOrders.blue.time > 0 && game.shields?.identity?.time > 0 && game.shields.identity.strength > 0) return beat('practiceShielded');
    const steps = ['practiceMove', 'practiceMark', 'practiceShield', 'practiceRepair', 'practiceSwarm', 'practicePause', 'practiceReady'];
    return beat(steps[game.trainingStep] ?? 'practiceMove');
  }
  if (game.status !== 'running') return beat('ready');

  const critical = criticalService(game);
  if (critical) return beat(`${critical}Critical`);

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
    const failed = (game.assets ?? []).find((asset) => asset.health <= 0);
    if (failed?.id === 'identity') return 'Identity went offline. Protect the login gateway before the volley; repair after the impact.';
    if (failed?.id === 'app') return 'The public app went offline. Break the foothold early, then give Green room to repair.';
    if (game.core <= 0) return 'The core went offline. Keep an eye on service health while Red follows your mark.';
    return 'This response ended before Caldova was safe. Pause earlier to choose what needs protection most.';
  }
  if (game.status !== 'won') return 'Your response is still unfolding. Keep Caldova connected, one decision at a time.';

  const stats = game.stats ?? {};
  const recovered = stats.repaired > 0;
  if (stats.shielded > 0 && recovered) return "Caldova's logins, public app, and core stayed online. You paired pressure with protection and recovery.";
  if (stats.shielded > 0) return 'Caldova stayed online. Your shields absorbed damage while Red contained the attack.';
  if (recovered) return 'Caldova stayed online. Recovery helped your response endure the attack.';
  return 'Caldova stayed online. You broke the attack before losing its logins, public app, or core.';
}
