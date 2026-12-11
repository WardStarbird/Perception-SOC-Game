import * as THREE from 'three';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './interface.css';
import { version as GAME_VERSION } from '../package.json';
import { createSoundscape } from './audio.js';
import { placeWorldLabel } from './labels.js';
import { getKeyAction, getMovementInput } from './input.js';
import { createFeedbackReport, createFeedbackIssue } from './feedback.js';
import { createTitleScene } from './title-scene.js';
import { createAttackTell, updateAttackTell } from './attack-tells.js';
import { getMissionBeat, getDebriefInsight } from './story.js';
import { INTEL_REVIEWED, INTEL_SOURCES, THREAT_INTEL, PRODUCT_ROLES, GAME_METAPHOR } from './intel.js';
import { createDatacenter } from './datacenter.js';
import { createDuelChamber } from './duel-chamber.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  DEFAULT_VIEW_SIZE, createIsometricCamera, positionIsometricCamera, resizeIsometricCamera,
  getFrameDelta,
  createAgentVisual, animateAgent, createThreatVisual, animateThreat,
  createShieldMaterial, createCombatEffects, disposeVisual,
} from './visuals.js';
import {
  FINAL_WAVE, MAX_BARRIER, DIFFICULTIES, getWaveProgress, CORE_DEFINITION, getActiveAssets, enterDuel,
  ASSET_DEFINITIONS, ROLES, THREATS, TRAINING_GOAL, getTrainingInstruction, getTargetInfo, getSuggestedSupportTarget, getDatacenterStatus,
  createGame, startGame, startTraining, tickGame, useAbility, useSwarm,
  issueMove, selectThreat, inspectThreat, clearThreatMark, selectAsset, togglePause, moveActor,
} from './game.js';

const $ = (id) => document.getElementById(id);
const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const counters = {
  ttp: 'Red can contain this scout quickly. Blue shields buy time while you reposition.',
  ioc: 'It prioritizes Identity. Select the gateway, call Blue, then focus Red on the sprayer.',
  swarm: 'Fast and able to penetrate some shielding. Focus Red early; ask Green to repair the damage.',
  shell: 'Keep pressure on it to interrupt regeneration. Your Red Breach Pulse bypasses its armor.',
  boss: 'Onyx attacks the Core uplink and accelerates below half health. Focus Red, deploy your swarm, and protect the uplink.',
};
const canvas = $('world');
document.documentElement.style.setProperty('--team-blue', ROLES.blue.color);
document.documentElement.style.setProperty('--team-green', ROLES.green.color);
const sound = createSoundscape();
canvas.dataset.renderState = 'loading';
function reportSceneFailure(message, error) {
  if (canvas.dataset.renderState === 'error') return;
  canvas.dataset.renderState = 'error';
  $('train').disabled = $('deploy').disabled = $('practice').disabled = $('help-tutorial').disabled = $('start-session').disabled = true;
  if ($('playbook-dialog').open) $('playbook-dialog').close();
  $('fatal').textContent = message;
  $('fatal').hidden = false;
  console.error(message, error);
}
window.addEventListener('error', (event) => {
  if (event.error && event.filename.startsWith(window.location.origin)) {
    reportSceneFailure('The 3D SOC stopped before it could finish drawing. Reload the page. If it persists, check the browser console for the rendering error.', event.error);
  }
});
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  reportSceneFailure(`The SOC simulation could not start. Enable WebGL2 / hardware acceleration and reload. ${error.message}`, error);
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  reportSceneFailure('The graphics context was lost. Reload the page to restart Caldova SOC.', new Error('WebGL context lost'));
});
renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
  reportSceneFailure('The browser could not compile the 3D lighting. Enable hardware acceleration or try another WebGL2-capable browser.', {
    program: gl.getProgramInfoLog(program), vertex: gl.getShaderInfoLog(vertex), fragment: gl.getShaderInfoLog(fragment),
  });
};
const scene = new THREE.Scene();
const camera = createIsometricCamera(window.innerWidth / window.innerHeight);
const hdrSupported = renderer.extensions.has('EXT_color_buffer_float');
const environment = createDatacenter(scene, renderer, hdrSupported);
const datacenterFloor = new THREE.Group();
datacenterFloor.add(...scene.children.filter((object) => !object.isLight));
scene.add(datacenterFloor);
const duelWorld = createDuelChamber();
scene.add(duelWorld.group);
const cameraTarget = new THREE.Vector3(2, 0, 6);
let zoomSize = DEFAULT_VIEW_SIZE;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const titleWorld = createTitleScene({ aspect: window.innerWidth / window.innerHeight, reducedMotion, environmentMap: scene.environment });
const scenePass = new RenderPass(scene, camera);
let composer = null;
if (hdrSupported) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 0 });
  composer = new EffectComposer(renderer, target);
  composer.addPass(scenePass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.18, 0.4, 1.5));
  composer.addPass(new OutputPass());
} else {
  console.warn('HDR color buffers are unavailable. Caldova SOC is using standard lighting without bloom.');
}
canvas.dataset.lightingMode = hdrSupported ? 'cinematic' : 'standard';
$('graphics-status').hidden = hdrSupported;
const mesh = (geometry, mat, parent, x = 0, y = 0, z = 0) => {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};
const box = (w, h, d, mat, parent, x = 0, y = 0, z = 0) =>
  mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z);
const floorRing = (radius, color, parent = scene) => {
  const ring = mesh(new THREE.TorusGeometry(radius, 0.035, 6, 48), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.9, depthWrite: false,
  }), parent, 0, 0.06, 0);
  ring.rotation.x = -Math.PI / 2;
  return ring;
};

const hero = createAgentVisual('red', true);
scene.add(hero);
const heroRing = floorRing(0.88, 0x62ddf3);
const selectionRing = floorRing(1, 0xffcc7b);
selectionRing.visible = false;
const routeRing = floorRing(0.55, 0x62ddf3);
routeRing.visible = false;
const trainingRing = floorRing(0.9, 0x76b9ff);
trainingRing.position.set(TRAINING_GOAL.x, 0.07, TRAINING_GOAL.z);
trainingRing.visible = false;
const trainingBay = new THREE.Group();
for (const x of [-1.5, 10.5]) box(0.06, 0.025, 10, new THREE.MeshBasicMaterial({ color: 0x76b9ff }), trainingBay, x, 0.04, 13);
for (const z of [8, 18]) box(12, 0.025, 0.06, new THREE.MeshBasicMaterial({ color: 0x76b9ff }), trainingBay, 4.5, 0.04, z);
scene.add(trainingBay);
trainingBay.visible = false;
const barriers = [CORE_DEFINITION, ...ASSET_DEFINITIONS].map(({ id }) => {
  const asset = id === 'core' ? { x: 0, z: 0 } : ASSET_DEFINITIONS.find((entry) => entry.id === id);
  const material = createShieldMaterial();
  const object = mesh(new THREE.SphereGeometry(3.2, 32, 20), material, scene, asset.x, 1.4, asset.z);
  object.visible = false;
  return { id, object, material, impact: 0 };
});
const enemyViews = new Map();
const enemyIntents = new Map();
const allyViews = new Map();
const enemyLabels = new Map();
const threatButtons = new Map();
const combatEffects = createCombatEffects(scene, reducedMotion);
const routeDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 5, 4), new THREE.MeshBasicMaterial({ color: 0x62ddf3, toneMapped: false }), 96);
routeDots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
routeDots.frustumCulled = false;
routeDots.count = 0;
scene.add(routeDots);
const routeTransform = new THREE.Object3D();
const pickRay = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const keys = new Set();
let game = createGame();
let titleOpen = true;
let dirty = true;
let lastTime = null;
let lastUiTime = 0;
let previousStatus = game.status;
let noticeTime = 0;
let visualTime = 0;
let previousKills = 0;
let openingAnnounced = false;
let cameraTrauma = 0;
let previousBeat = '';
let feedbackContext = null;
let resumeAfterFeedback = false;
let previousWave = 0;
let previousResting = false;
let waveBannerTime = 0;
let previousChamber = 'datacenter';

function resize() {
  const aspect = window.innerWidth / window.innerHeight;
  resizeIsometricCamera(camera, aspect, titleOpen ? 8.5 : zoomSize);
  titleWorld.resize(aspect);
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
}
resize();
window.addEventListener('resize', resize);

function createEnemy(enemy) {
  const group = createThreatVisual(enemy.type);
  group.userData.type = enemy.type;
  group.userData.lastHealth = enemy.health;
  group.traverse((child) => { child.userData.enemyId = enemy.id; });
  scene.add(group);
  return group;
}

function removeView(group) {
  scene.remove(group);
  disposeVisual(group);
}

function showNotice(text, duration = 4) {
  $('notice').textContent = text;
  noticeTime = duration;
}

function chooseThreat(id) {
  const inspecting = game.status === 'paused';
  if (!(inspecting ? inspectThreat(game, id) : selectThreat(game, id))) {
    showNotice('That threat is already contained. Choose another target.');
    return;
  }
  dirty = true;
  if (inspecting) openIntel();
  else sound.cue('mark');
}

function chooseAsset(id) {
  if (id !== 'core' && !getActiveAssets(game).some((asset) => asset.id === id)) {
    showNotice('That server joins the defense in a later wave.');
    return;
  }
  if (game.mode === 'training' && game.status === 'running') {
    showNotice('The tutorial picks the service. Click the glowing action.');
    return;
  }
  if (game.status !== 'paused' && game.selectedAssetId === id) game.selectedAssetId = null;
  else selectAsset(game, id);
  dirty = true;
  if (game.status === 'paused') openIntel();
}

for (const asset of [...ASSET_DEFINITIONS, CORE_DEFINITION]) {
  const { id } = asset;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'asset-button';
  button.dataset.asset = id;
  button.style.setProperty('--service-color', asset.color);
  const name = document.createElement('span');
  name.className = 'asset-name';
  const marker = document.createElement('span');
  marker.className = 'service-key';
  marker.textContent = asset.marker;
  name.append(marker, asset.shortName);
  const meter = document.createElement('span');
  meter.className = 'meter';
  meter.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('i');
  fill.id = `${id}-meter`;
  meter.append(fill);
  const value = document.createElement('b');
  value.id = `${id}-value`;
  value.textContent = '100%';
  const attack = document.createElement('small');
  attack.className = 'asset-attack';
  attack.hidden = true;
  button.append(name, value, meter, attack);
  document.querySelector('.asset-rail').append(button);
}

function createThreatControls(enemy) {
  const definition = THREATS[enemy.type];
  const color = `#${definition.color.toString(16).padStart(6, '0')}`;
  const label = document.createElement('button');
  label.type = 'button';
  label.className = 'threat-tag';
  label.dataset.enemyId = String(enemy.id);
  label.style.setProperty('--threat-color', color);
  const name = document.createElement('strong');
  name.textContent = enemy.trainingDummy ? 'PRACTICE TARGET' : THREAT_INTEL[enemy.type].label;
  const meter = document.createElement('span');
  meter.className = 'meter';
  meter.append(document.createElement('i'));
  const technique = document.createElement('span');
  technique.className = 'technique-tag';
  technique.textContent = enemy.type === 'boss' ? 'G0138 / game proxy' : definition.ttp;
  label.append(name, technique, meter);
  label.title = 'Click to mark. Pause first to inspect without committing.';
  label.addEventListener('click', () => chooseThreat(enemy.id));
  $('threat-labels').append(label);
  enemyLabels.set(enemy.id, label);
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.enemyId = String(enemy.id);
  button.style.setProperty('--threat-color', color);
  const title = document.createElement('strong');
  title.textContent = definition.name;
  button.append(title, document.createElement('span'));
  button.addEventListener('click', () => chooseThreat(enemy.id));
  $('threat-list').append(button);
  threatButtons.set(enemy.id, button);
}

function syncActors(dt = 0) {
  const enemyIds = new Set(game.enemies.map((enemy) => enemy.id));
  for (const [id, view] of enemyViews) if (!enemyIds.has(id)) {
    if (game.status !== 'ready') combatEffects.hit({ x: view.position.x, y: 1.2, z: view.position.z }, THREATS[view.userData.type].color, true);
    removeView(view);
    enemyViews.delete(id);
    const intent = enemyIntents.get(id);
    scene.remove(intent.tell, intent.ring);
    disposeVisual(intent.tell);
    intent.ring.geometry.dispose();
    intent.ring.material.dispose();
    enemyIntents.delete(id);
    enemyLabels.get(id).remove();
    threatButtons.get(id).remove();
    enemyLabels.delete(id);
    threatButtons.delete(id);
  }
  for (const enemy of game.enemies) {
    if (!enemyViews.has(enemy.id)) {
      enemyViews.set(enemy.id, createEnemy(enemy));
      createThreatControls(enemy);
      const tell = createAttackTell(enemy.type);
      const ring = floorRing(1, THREATS[enemy.type].color);
      scene.add(tell);
      enemyIntents.set(enemy.id, { tell, ring });
    }
    const group = enemyViews.get(enemy.id);
    group.visible = !(game.mode === 'training' && game.trainingStep === 0 && enemy.trainingDummy);
    group.position.set(enemy.x, reducedMotion ? 0.15 : 0.15 + Math.sin(visualTime * 2 + enemy.phase) * 0.1, enemy.z);
    const destination = enemy.targetId ? getTargetInfo(game, enemy.targetId) : game.player;
    group.rotation.y = Math.atan2(destination.x - enemy.x, destination.z - enemy.z);
    const intent = enemyIntents.get(enemy.id);
    intent.ring.visible = Boolean(enemy.attacking && enemy.targetId);
    const charge = 1 - Math.min(1, enemy.attackTimer / Math.max(THREATS[enemy.type].interval, DIFFICULTIES[game.difficulty].windup));
    updateAttackTell(intent.tell, enemy, destination, charge, dt, reducedMotion);
    if (intent.ring.visible) {
      intent.ring.position.set(destination.x, 0.09, destination.z);
      intent.ring.scale.setScalar(destination.radius + 0.5);
      intent.ring.material.opacity = 0.2 + charge * 0.6;
    }
    if (enemy.health < group.userData.lastHealth) {
      group.userData.hit = 1;
      combatEffects.hit({ x: enemy.x, y: 1.2, z: enemy.z }, THREATS[enemy.type].color);
    }
    group.userData.lastHealth = enemy.health;
    animateThreat(group, enemy, visualTime, dt, reducedMotion);
    const selected = game.focusTargetId === enemy.id;
    enemyLabels.get(enemy.id).setAttribute('aria-pressed', String(selected));
    enemyLabels.get(enemy.id).querySelector('.meter i').style.width = `${Math.max(0, enemy.health) / (enemy.maxHealth ?? THREATS[enemy.type].health) * 100}%`;
    threatButtons.get(enemy.id).setAttribute('aria-pressed', String(game.selectedEnemyId === enemy.id));
    threatButtons.get(enemy.id).lastElementChild.textContent = `${enemy.type === 'boss' ? 'Fictional actor proxy' : THREATS[enemy.type].technique} / ${Math.ceil(enemy.health)} HP`;
  }
  const allyIds = new Set(game.allies.map((ally) => ally.id));
  for (const [id, view] of allyViews) if (!allyIds.has(id)) {
    removeView(view);
    allyViews.delete(id);
  }
  for (const ally of game.allies) {
    if (!allyViews.has(ally.id)) {
      const group = createAgentVisual(ally.role);
      group.position.set(ally.x, 0, ally.z);
      scene.add(group);
      allyViews.set(ally.id, group);
      if (!reducedMotion) combatEffects.arrival({ x: ally.x, z: ally.z }, ROLES[ally.role].color);
    }
    const group = allyViews.get(ally.id);
    const moving = Math.hypot(group.position.x - ally.x, group.position.z - ally.z) > 0.005;
    group.position.set(ally.x, 0, ally.z);
    if (dt > 0 && game.swarmActions.some((action) => action.role === ally.role && Math.hypot(action.from.x - ally.x, action.from.z - ally.z) < 0.6)) {
      if (ally.role === 'red') group.userData.recoil = 1;
      else group.userData.casting = 0.5;
    }
    animateAgent(group, visualTime, dt, moving, ally.yaw, reducedMotion);
  }
  const moving = Math.hypot(hero.position.x - game.player.x, hero.position.z - game.player.z) > 0.005;
  hero.position.set(game.player.x, 0, game.player.z);
  if (dt > 0 && game.playerShots.length) hero.userData.recoil = 1;
  animateAgent(hero, visualTime, dt, moving, game.player.yaw, reducedMotion);
  heroRing.position.set(game.player.x, 0.065, game.player.z);
  heroRing.scale.setScalar(1 + Math.sin(visualTime * 2) * 0.035);
  for (const barrier of barriers) {
    const shield = game.shields[barrier.id];
    barrier.object.visible = shield.strength > 0 && shield.time > 0 && (barrier.id === 'core' || getActiveAssets(game).some((asset) => asset.id === barrier.id));
    if (game.shieldEvents.some((event) => event.targetId === barrier.id) && dt > 0) barrier.impact = 1;
    barrier.impact = Math.max(0, barrier.impact - dt * 2);
    barrier.material.uniforms.uTime.value = visualTime;
    barrier.material.uniforms.uStrength.value = shield.strength / MAX_BARRIER;
    barrier.material.uniforms.uImpact.value = barrier.impact;
  }
  trainingBay.visible = game.mode === 'training';
  trainingRing.visible = game.mode === 'training' && game.trainingStep === 0;
  routeRing.visible = Boolean(game.moveTarget);
  if (game.moveTarget) routeRing.position.set(game.moveTarget.x, 0.065, game.moveTarget.z);
  const enemy = game.enemies.find((entry) => entry.id === game.selectedEnemyId);
  const asset = game.selectedAssetId ? getTargetInfo(game, game.selectedAssetId) : null;
  selectionRing.visible = Boolean(enemy || asset);
  if (enemy || asset) {
    const selected = enemy ?? asset;
    selectionRing.position.set(selected.x, 0.07, selected.z);
    selectionRing.scale.setScalar(enemy ? THREATS[enemy.type].radius + 0.6 : asset.radius + 0.5);
  }
  let count = 0;
  let from = game.player;
  for (const point of game.movePath) {
    const distance = Math.hypot(point.x - from.x, point.z - from.z);
    const steps = Math.ceil(distance / 0.65);
    for (let step = 1; step <= steps && count < 96; step++) {
      routeTransform.position.set(from.x + (point.x - from.x) * step / steps, 0.1, from.z + (point.z - from.z) * step / steps);
      routeTransform.scale.setScalar(0.85 + Math.sin(visualTime * 4 - count * 0.5) * 0.15);
      routeTransform.updateMatrix();
      routeDots.setMatrixAt(count++, routeTransform.matrix);
    }
    from = point;
    if (count === 96) break;
  }
  routeDots.count = count;
  routeDots.instanceMatrix.needsUpdate = true;
}

function projectLabel(element, position) {
  const point = position.clone().project(camera);
  element.hidden = point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.1 || Math.abs(point.y) > 1.1;
  element.style.left = `${(point.x * 0.5 + 0.5) * window.innerWidth}px`;
  element.style.top = `${(-point.y * 0.5 + 0.5) * window.innerHeight}px`;
}

function updateWorldLabels() {
  const inField = !titleOpen && ['running', 'paused'].includes(game.status);
  const priority = (enemy) => enemy.id === game.focusTargetId ? 3 : enemy.id === game.selectedEnemyId ? 2 : enemy.attacking ? 1 : 0;
  const ordered = [...game.enemies].sort((a, b) => priority(b) - priority(a) || Math.hypot(a.x - game.player.x, a.z - game.player.z) - Math.hypot(b.x - game.player.x, b.z - game.player.z));
  const tracked = new Set(ordered.slice(0, 4).map((enemy) => enemy.id));
  const occupied = [...document.querySelectorAll('[data-hud-surface]')].map((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }).filter((rect) => rect.width > 0 && rect.height > 0);
  $('hero-label').hidden = !inField;
  $('training-marker').hidden = !(inField && game.mode === 'training' && game.trainingStep === 0);
  $('move-marker').hidden = !(inField && game.moveTarget);
  if (inField) projectLabel($('hero-label'), new THREE.Vector3(game.player.x, 3.2, game.player.z));
  if (!$('training-marker').hidden) projectLabel($('training-marker'), new THREE.Vector3(TRAINING_GOAL.x, 0.7, TRAINING_GOAL.z));
  if (!$('move-marker').hidden) projectLabel($('move-marker'), new THREE.Vector3(game.moveTarget.x, 0.3, game.moveTarget.z));
  if (!$('hero-label').hidden) {
    const rect = $('hero-label').getBoundingClientRect();
    occupied.push({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
  }
  for (const enemy of ordered) {
    const label = enemyLabels.get(enemy.id);
    const cluster = enemy.trainingDummy && ['pulse', 'swarm'].includes(enemy.practiceGroup)
      ? game.enemies.filter((entry) => entry.practiceGroup === enemy.practiceGroup)
      : [];
    const name = cluster.length > 1 ? `${enemy.practiceGroup === 'pulse' ? 'PULSE CLUSTER' : 'SWARM TARGETS'} x${cluster.length}`
      : enemy.trainingDummy ? 'PRACTICE TARGET' : THREAT_INTEL[enemy.type].label;
    if (cluster.length > 1 && enemy !== cluster[Math.floor(cluster.length / 2)]) { label.hidden = true; continue; }
    if (!inField || (game.mode === 'training' && game.trainingStep === 0 && enemy.trainingDummy) || (!enemy.trainingDummy && !tracked.has(enemy.id))) { label.hidden = true; continue; }
    const height = enemy.type === 'boss' ? 5.2 : enemy.type === 'swarm' ? 1.8 : 2.6;
    const point = new THREE.Vector3(enemy.x, height, enemy.z);
    projectLabel(label, point);
    if (label.firstElementChild.textContent !== name) label.firstElementChild.textContent = name;
    const outsideView = label.hidden;
    label.hidden = false;
    const dimensions = label.getBoundingClientRect();
    const placement = placeWorldLabel(
      { x: parseFloat(label.style.left), y: parseFloat(label.style.top) },
      { width: dimensions.width, height: dimensions.height },
      { width: window.innerWidth, height: window.innerHeight }, occupied,
    );
    label.hidden = placement.obscured;
    label.classList.toggle('edge-indicator', outsideView || placement.displaced);
    label.title = outsideView || placement.displaced ? 'Tracked beyond this view. Click to intercept; pause first to inspect.' : 'Click to mark. Pause first to inspect.';
    label.style.left = `${placement.x + placement.width / 2}px`;
    label.style.top = `${placement.y + placement.height}px`;
    if (!placement.obscured) occupied.push(placement);
  }
}

function resetGame(next) {
  for (const group of [...enemyViews.values(), ...allyViews.values()]) removeView(group);
  enemyViews.clear(); allyViews.clear();
  for (const intent of enemyIntents.values()) {
    scene.remove(intent.tell, intent.ring);
    disposeVisual(intent.tell);
    intent.ring.geometry.dispose(); intent.ring.material.dispose();
  }
  enemyIntents.clear();
  for (const label of enemyLabels.values()) label.remove();
  for (const button of threatButtons.values()) button.remove();
  enemyLabels.clear(); threatButtons.clear();
  combatEffects.clear();
  hero.userData.recoil = hero.userData.casting = 0;
  for (const barrier of barriers) barrier.impact = 0;
  game = next;
  titleOpen = next.status === 'ready';
  cameraTrauma = 0;
  previousBeat = '';
  previousWave = 0;
  previousResting = false;
  waveBannerTime = 0;
  previousChamber = 'datacenter';
  if ($('duel-entry').open) $('duel-entry').close();
  if ($('playbook-dialog').open) $('playbook-dialog').close();
  if ($('intel-dialog').open) $('intel-dialog').close();
  if ($('help-dialog').open) $('help-dialog').close();
  resumeAfterFeedback = false;
  if ($('feedback-dialog').open) $('feedback-dialog').close();
  keys.clear();
  previousStatus = game.status;
  previousKills = game.kills;
  openingAnnounced = false;
  dirty = true;
  cameraTarget.set(game.player.x * 0.5, 0, game.player.z * 0.5);
  resize();
  renderer.shadowMap.needsUpdate = true;
  syncActors();
  updateUI();
  canvas.focus({ preventScroll: true });
}

function deploy() {
  resetGame(startGame('red', $('difficulty').value));
  $('notice').textContent = '';
  noticeTime = 0;
  sound.setPaused(false);
  sound.cue('chapter');
}
function train() {
  resetGame(startTraining());
  $('notice').textContent = '';
  noticeTime = 0;
}
function pauseGame() {
  if (game.status === 'running') togglePause(game);
  keys.clear();
  dirty = true;
}
function toggleGamePause() {
  if (titleOpen) return;
  togglePause(game);
  keys.clear();
  dirty = true;
}
function openIntel() {
  pauseGame();
  if (!$('intel-dialog').open) $('intel-dialog').showModal();
  $('dossier').open = titleOpen;
  dirty = true;
}
function closeIntel() {
  $('intel-dialog').close();
  dirty = true;
  canvas.focus({ preventScroll: true });
}
function holdRed() {
  if (!clearThreatMark(game)) {
    showNotice('Red is already holding. Swarms remain autonomous.');
    return;
  }
  showNotice('RED HOLD / Standing team fire stopped.', 2);
  dirty = true;
}
function openHelp() {
  pauseGame();
  $('help-dialog').showModal();
}

function filterPlaybooks() {
  const query = $('playbook-search').value.trim().toLowerCase();
  let matches = 0;
  for (const card of document.querySelectorAll('.playbook-card')) {
    card.hidden = !card.textContent.toLowerCase().includes(query);
    if (!card.hidden) matches++;
  }
  $('playbook-empty').hidden = matches > 0;
}

function showPlaybookStep(setup) {
  $('playbook-dialog').dataset.step = setup ? 'session' : 'catalog';
  $('playbook-title').textContent = setup ? 'Protect against a threat' : 'What would you like your agents to do?';
  $('playbook-catalog').hidden = setup;
  $('playbook-session').hidden = !setup;
  $('playbook-back').hidden = !setup;
  $('playbook-footer').hidden = !setup;
  $('start-session').disabled = !setup || canvas.dataset.renderState !== 'ready';
  const settings = DIFFICULTIES[$('difficulty').value];
  $('session-difficulty').textContent = `${settings.name} / ${settings.waveSizes.join(' / ')} threats across three waves`;
  (setup ? $('playbook-article') : $('playbook-search')).focus();
}

function openPlaybooks() {
  keys.clear();
  $('playbook-search').value = '';
  filterPlaybooks();
  showPlaybookStep(false);
  $('playbook-dialog').showModal();
  $('playbook-search').focus();
}

function updateFeedbackPreview() {
  const message = $('feedback-message').value;
  const valid = Boolean(feedbackContext && message.trim());
  $('copy-feedback').disabled = !valid;
  $('feedback-github').setAttribute('aria-disabled', String(!valid));
  if (!valid) {
    $('feedback-report').value = '';
    $('feedback-github').removeAttribute('href');
    $('feedback-status').textContent = 'GitHub needs sign-in. Copy the report to share with your presenter instead.';
    return;
  }
  const kind = $('feedback-kind').value;
  const report = createFeedbackReport(kind, message, feedbackContext);
  const issue = createFeedbackIssue(kind, report, GAME_VERSION);
  $('feedback-report').value = report;
  $('feedback-github').href = issue.url;
  $('feedback-status').textContent = issue.requiresPaste
    ? 'Long report: copy it, then paste it into the GitHub form.'
    : 'Review your prefilled report on GitHub before submitting. Or copy it to your presenter.';
}

function openFeedback() {
  if ($('feedback-dialog').open) return;
  feedbackContext = {
    version: GAME_VERSION, platform: location.protocol === 'glasshouse:' ? 'Windows desktop' : 'Browser',
    mode: titleOpen ? 'Title' : game.mode === 'training' ? 'Tutorial' : game.chamber === 'duel' ? 'Boss duel' : 'Incident',
    difficulty: game.difficulty, phase: `${game.wave} / ${FINAL_WAVE}`,
    time: formatTime(game.time), state: game.status,
  };
  resumeAfterFeedback = game.status === 'running';
  pauseGame();
  updateFeedbackPreview();
  $('feedback-dialog').showModal();
  $('feedback-message').focus();
}

function hasPulseTarget() {
  return game.enemies.some((enemy) => Math.hypot(enemy.x - game.player.x, enemy.z - game.player.z) <= 14);
}

function command(role) {
  if (game.mode === 'training') {
    const unlocked = role === 'red'
      ? game.trainingStep > 1 || game.trainingCombatPhase === 'pulse'
      : role === 'blue' ? game.trainingStep >= 2 : game.trainingStep >= 3;
    if (!unlocked) { showNotice('Blue will introduce that command shortly.'); return; }
  }
  if (role === 'red' && !hasPulseTarget()) {
    showNotice('Move closer. Pulse hits nearby threats.');
    return;
  }
  const destination = role === 'red' ? null : game.selectedAssetId ?? getSuggestedSupportTarget(game, role);
  if (role === 'green' && getTargetInfo(game, destination).health >= 100) {
    showNotice('No damage here. Your other systems may need Green.');
    return;
  }
  if (!useAbility(game, role, destination)) {
    showNotice(game.status === 'paused' ? 'Resume to act.' : `${ROLES[role].name} is recharging.`);
    return;
  }
  hero.userData.casting = 0.5;
  if (role === 'red') {
    combatEffects.pulse(game.player, ROLES.red.color);
    sound.cue('pulse');
    cameraTrauma = Math.max(cameraTrauma, 0.14);
  }
  else {
    const asset = getTargetInfo(game, destination);
    combatEffects.pulse(asset, ROLES[role].color, asset.radius + 0.7);
    if (role === 'green') combatEffects.shot({
      from: { x: game.player.x, y: 1.4, z: game.player.z },
      to: { x: asset.x, y: 2, z: asset.z },
    }, ROLES.green.color, 'green');
    sound.cue(role === 'blue' ? 'shield' : 'repair');
  }
  showNotice(role === 'red' ? 'PULSE' : `${role === 'blue' ? 'SHIELDED' : 'RESTORED'} / ${getTargetInfo(game, destination).name}`, 1.5);
  dirty = true;
}
function swarm() {
  if (game.mode === 'training' && game.trainingStep < 4) {
    showNotice('Blue will introduce the swarm shortly.');
    return;
  }
  if (!useSwarm(game)) {
    showNotice(game.status === 'paused' ? 'Resume to deploy reinforcements.' : game.swarmCooldown > 0 ? `Swarm recharges in ${Math.ceil(game.swarmCooldown)} seconds.` : 'Reinforcements are unavailable.');
    return;
  }
  sound.cue('swarm');
  cameraTrauma = Math.max(cameraTrauma, 0.2);
  showNotice('24 agents. Swarm deployed.', 2);
  dirty = true;
}

$('train').addEventListener('click', openPlaybooks);
$('enter-duel').addEventListener('click', () => {
  if (!enterDuel(game)) { showNotice('Clear all three waves before entering the duel.'); return; }
  $('duel-entry').close();
  zoomSize = DEFAULT_VIEW_SIZE;
  resize();
  renderer.shadowMap.needsUpdate = true;
  keys.clear();
  dirty = true;
  canvas.focus({ preventScroll: true });
});
$('leave-duel').addEventListener('click', () => resetGame(createGame()));
$('duel-entry').addEventListener('cancel', (event) => event.preventDefault());
$('playbook-search').addEventListener('input', filterPlaybooks);
$('protect-playbook').addEventListener('click', () => showPlaybookStep(true));
$('playbook-back').addEventListener('click', () => showPlaybookStep(false));
$('close-playbooks').addEventListener('click', () => $('playbook-dialog').close());
$('cancel-playbook').addEventListener('click', () => $('playbook-dialog').close());
$('playbook-dialog').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  $('playbook-dialog').close();
});
$('playbook-dialog').addEventListener('close', () => { if (titleOpen) $('train').focus({ preventScroll: true }); });
$('start-session').addEventListener('click', () => {
  if (!$('playbook-article').reportValidity()) return;
  $('playbook-dialog').close();
  deploy();
});
$('practice').addEventListener('click', train);
$('help-tutorial').addEventListener('click', train);
$('tutorial-skip').addEventListener('click', deploy);
$('deploy').addEventListener('click', deploy);
$('deploy-from-training').addEventListener('click', deploy);
$('restart').addEventListener('click', deploy);
$('result-training').addEventListener('click', train);
$('result-briefing').addEventListener('click', () => resetGame(createGame()));
$('intel-button').addEventListener('click', openIntel);
$('title-intel').addEventListener('click', openIntel);
$('title-help').addEventListener('click', openHelp);
$('close-intel').addEventListener('click', closeIntel);
$('intel-resume').addEventListener('click', () => { closeIntel(); if (game.status === 'paused') toggleGamePause(); });
$('focus-threat').addEventListener('click', () => { if (game.selectedEnemyId !== null) { selectThreat(game, game.selectedEnemyId); dirty = true; } });
$('hold-red').addEventListener('click', holdRed);
$('hold-red-intel').addEventListener('click', holdRed);
$('help-button').addEventListener('click', openHelp);
$('feedback-button').addEventListener('click', openFeedback);
$('title-feedback').addEventListener('click', openFeedback);
$('result-feedback').addEventListener('click', openFeedback);
$('close-feedback').addEventListener('click', () => $('feedback-dialog').close());
$('feedback-dialog').addEventListener('close', () => {
  const resume = resumeAfterFeedback;
  resumeAfterFeedback = false;
  if (resume && game.status === 'paused') toggleGamePause();
  dirty = true;
  canvas.focus({ preventScroll: true });
});
$('feedback-form').addEventListener('submit', (event) => event.preventDefault());
$('feedback-message').addEventListener('input', updateFeedbackPreview);
$('feedback-kind').addEventListener('change', updateFeedbackPreview);
$('feedback-github').addEventListener('click', (event) => {
  if (!$('feedback-message').reportValidity()) event.preventDefault();
});
$('copy-feedback').addEventListener('click', async () => {
  if (!$('feedback-message').reportValidity()) return;
  try {
    await navigator.clipboard.writeText($('feedback-report').value);
    $('feedback-status').textContent = 'Report copied. Paste it into your message or GitHub issue.';
  } catch (error) {
    console.warn('Feedback clipboard access was unavailable.', error.message);
    $('feedback-details').open = true;
    $('feedback-report').focus();
    $('feedback-report').select();
    $('feedback-status').textContent = 'Clipboard blocked. The report is selected; copy it with Ctrl+C or Command+C.';
  }
});
$('close-help').addEventListener('click', () => $('help-dialog').close());
$('pause').addEventListener('click', toggleGamePause);
$('resume').addEventListener('click', toggleGamePause);
$('red-command').addEventListener('click', () => command('red'));
$('blue-command').addEventListener('click', () => command('blue'));
$('green-command').addEventListener('click', () => command('green'));
$('swarm-command').addEventListener('click', swarm);
$('auto-attack').addEventListener('click', () => { game.autoAttack = !game.autoAttack; dirty = true; });
$('sound-toggle').addEventListener('click', async () => {
  try {
    await sound.setEnabled(!sound.enabled);
    $('sound-toggle').setAttribute('aria-pressed', String(sound.enabled));
    $('sound-toggle').textContent = sound.enabled ? 'Sound on' : 'Sound off';
    sound.cue('mark');
  } catch (error) {
    console.error('Game audio could not start.', error);
    showNotice('Sound is unavailable in this browser.');
    $('sound-toggle').textContent = 'Sound unavailable';
    $('sound-toggle').disabled = true;
  }
});
$('training-marker').addEventListener('click', () => { issueMove(game, TRAINING_GOAL.x, TRAINING_GOAL.z); dirty = true; });
for (const button of document.querySelectorAll('[data-asset]')) button.addEventListener('click', () => chooseAsset(button.dataset.asset));
function zoom(delta) { zoomSize = THREE.MathUtils.clamp(zoomSize + delta, 10, 26); resize(); }
$('zoom-in').addEventListener('click', () => zoom(-1.5));
$('zoom-out').addEventListener('click', () => zoom(1.5));
$('center-camera').addEventListener('click', () => { zoomSize = DEFAULT_VIEW_SIZE; cameraTarget.set(game.player.x * 0.5, 0, game.player.z * 0.5); resize(); });
canvas.addEventListener('wheel', (event) => { event.preventDefault(); zoom(Math.sign(event.deltaY)); }, { passive: false });
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener('pointerdown', (event) => {
  if (titleOpen || $('intel-dialog').open || $('help-dialog').open || $('feedback-dialog').open || !['running', 'paused'].includes(game.status) || ![0, 2].includes(event.button)) return;
  canvas.focus({ preventScroll: true });
  const rect = canvas.getBoundingClientRect();
  pickRay.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1), camera);
  const hit = pickRay.intersectObjects([...enemyViews.values()].filter((view) => view.visible).concat(game.chamber === 'duel' ? duelWorld.blockers : environment.blockers), true)[0];
  if (hit && event.button === 0) {
    if (hit.object.userData.enemyId !== undefined) { chooseThreat(hit.object.userData.enemyId); return; }
    if (hit.object.userData.assetId) { chooseAsset(hit.object.userData.assetId); return; }
    showNotice('That is server-rack cover. Click a clear aisle beside it.');
    return;
  }
  const point = pickRay.ray.intersectPlane(ground, new THREE.Vector3());
  if (point) {
    if (!issueMove(game, point.x, point.z)) showNotice('No clear route there. Choose an aisle inside the amber boundary.');
    else combatEffects.move(point);
  }
  dirty = true;
});
window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target.isContentEditable || $('duel-entry').open || $('playbook-dialog').open || $('help-dialog').open || $('feedback-dialog').open) return;
  if (event.code === 'KeyQ' && !event.repeat && ['running', 'paused'].includes(game.status)) {
    event.preventDefault();
    holdRed();
    return;
  }
  if ($('intel-dialog').open) {
    if (event.code === 'Space' && game.status === 'paused' && !event.repeat) { event.preventDefault(); closeIntel(); toggleGamePause(); }
    return;
  }
  if (event.code === 'KeyH' && !event.repeat) { openHelp(); return; }
  if (event.code === 'KeyI' && !event.repeat) { openIntel(); return; }
  if (titleOpen) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (['Space', 'Escape', 'KeyP'].includes(event.code) && !event.repeat) { toggleGamePause(); return; }
  if (game.status !== 'running') return;
  keys.add(event.code);
  if (event.repeat) return;
  const action = getKeyAction(event.code);
  if (action === 'pulse') command('red');
  if (action === 'shield') command('blue');
  if (action === 'repair') command('green');
  if (action === 'swarm') swarm();
  if (event.code === 'KeyF') { game.autoAttack = !game.autoAttack; dirty = true; }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', pauseGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

function briefingTechnique(type) {
  const threat = THREATS[type];
  for (const button of $('brief-threats').children) button.setAttribute('aria-pressed', String(button.dataset.type === type));
  $('brief-ttp').textContent = type === 'boss' ? 'G0138 / Actor profile' : `${threat.ttp} / ${threat.technique}`;
  $('brief-threat-title').textContent = threat.name;
  $('brief-threat-copy').textContent = THREAT_INTEL[type].fact;
  $('brief-counter').textContent = THREAT_INTEL[type].lesson;
}
for (const [type, threat] of Object.entries(THREATS)) {
  const button = document.createElement('button');
  button.type = 'button'; button.dataset.type = type; button.textContent = threat.actor ?? threat.ttp;
  button.addEventListener('click', () => briefingTechnique(type));
  $('brief-threats').append(button);
}
briefingTechnique('boss');
for (const source of INTEL_SOURCES) {
  const link = document.createElement('a');
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = `${source.title} / ${source.date}`;
  $('intel-sources').append(link);
}
for (const [role, description] of PRODUCT_ROLES) {
  const entry = document.createElement('p');
  const label = document.createElement('strong');
  label.textContent = `${role} / `;
  entry.append(label, description);
  $('product-roles').append(entry);
}
const metaphor = document.createElement('p');
metaphor.className = 'fine-print';
metaphor.textContent = `${GAME_METAPHOR} Intelligence reviewed ${INTEL_REVIEWED}.`;
$('product-roles').append(metaphor);

function updateInspector() {
  const enemy = game.enemies.find((entry) => entry.id === game.selectedEnemyId);
  const asset = game.selectedAssetId ? getTargetInfo(game, game.selectedAssetId) : null;
  if (enemy) {
    const definition = THREATS[enemy.type];
    $('inspect-ttp').textContent = enemy.type === 'boss' ? 'G0138 / Actor profile' : `${definition.ttp} / ${definition.difficulty} game threat`;
    $('inspect-title').textContent = definition.name;
    $('inspect-fact').textContent = THREAT_INTEL[enemy.type].fact;
    $('inspect-copy').textContent = `Game interpretation: ${definition.behavior.toLowerCase()}. ${Math.ceil(enemy.health)} health remaining.`;
    $('inspect-counter').textContent = counters[enemy.type];
  } else if (asset) {
    $('inspect-ttp').textContent = 'Caldova / critical service';
    $('inspect-title').textContent = asset.name;
    $('inspect-fact').textContent = 'Keep this service online. Datacenter health reflects the weakest critical service.';
    $('inspect-copy').textContent = `${Math.ceil(asset.health)}% health / ${Math.ceil(game.shields[asset.id].strength)} shield.`;
    $('inspect-counter').textContent = 'Blue shields this service. Green restores integrity here, not across the whole organization.';
  } else {
    $('inspect-ttp').textContent = 'G0138 / Actor profile';
    $('inspect-title').textContent = 'Onyx Sleet';
    $('inspect-fact').textContent = THREAT_INTEL.boss.fact;
    $('inspect-copy').textContent = 'The live operation uses a fictional proxy and four technique-inspired enemy types. Boss powers are game mechanics, not claims about spearphishing.';
    $('inspect-counter').textContent = 'Mark an intruder. Shield and Repair choose priorities; select an asset to override.';
  }
  if (game.mode === 'training' && enemy) {
    $('inspect-title').textContent = 'Time stands still.';
    $('inspect-fact').textContent = THREAT_INTEL[enemy.type].lesson;
    $('inspect-copy').textContent = 'Looking is not an attack order.';
  }
  $('focus-threat').hidden = !enemy || game.mode === 'training';
  $('hold-red-intel').hidden = game.focusTargetId === null;
  $('focus-threat').textContent = game.status === 'paused' ? 'Queue attack for Red' : 'Mark for Red';
  $('attack-queued').hidden = !enemy || game.focusTargetId !== enemy.id;
  $('intel-resume').hidden = game.status !== 'paused';
  $('intel-resume').textContent = game.mode === 'training' && game.trainingStep === 5 ? 'FINISH TUTORIAL' : 'RESUME';
}

function updateUI() {
  const terminal = ['won', 'lost'].includes(game.status);
  const inField = game.status !== 'ready' && !titleOpen && !terminal;
  const tutorial = inField && game.mode === 'training';
  document.body.classList.toggle('title-mode', titleOpen);
  document.body.classList.toggle('tactical-paused', game.status === 'paused');
  document.body.classList.toggle('training-active', game.mode === 'training');
  $('title-screen').hidden = !titleOpen;
  $('hud').hidden = !inField;
  $('result-screen').hidden = !terminal || titleOpen;
  $('pause-screen').hidden = game.status !== 'paused' || titleOpen || $('help-dialog').open || $('intel-dialog').open || $('feedback-dialog').open;
  $('mode-name').textContent = game.status === 'paused' ? 'Paused' : game.mode === 'training' ? 'Tutorial' : DIFFICULTIES[game.difficulty].name;
  $('wave-label').textContent = game.mode === 'training' ? 'CALDOVA SOC / PRACTICE' : game.chamber === 'duel' ? 'FINAL DUEL / ONYX SLEET' : `WAVE ${game.wave} / ${FINAL_WAVE}`;
  $('wave-title').textContent = game.mode === 'training' ? 'Find your feet.' : game.chamber === 'duel' ? 'Protect the Core uplink.' : `Protect ${getActiveAssets(game).length} servers + Perception Core`;
  if (game.mode === 'training') $('threat-count').textContent = 'Safe. Self-paced. Pause anytime.';
  else {
    const progress = getWaveProgress(game);
    $('threat-count').textContent = game.nextWave > 0 ? `Wave clear. Next wave in ${Math.ceil(game.nextWave)}s` : `${progress.active} active / ${progress.incoming} incoming`;
    $('wave-progress-label').textContent = `${progress.cleared} / ${progress.total} contained / ${progress.remaining} left`;
    $('wave-progress').max = Math.max(1, progress.total);
    $('wave-progress').value = progress.cleared;
    $('wave-progress').setAttribute('aria-label', 'Threats contained this wave');
    if (game.chamber === 'duel') {
      const boss = game.enemies.find((enemy) => enemy.type === 'boss');
      $('threat-count').textContent = 'Defeat Onyx. Keep the uplink online.';
      $('wave-progress-label').textContent = boss ? `${Math.ceil(boss.health)} / ${boss.maxHealth} boss integrity` : 'Directing signal contained';
      $('wave-progress').max = DIFFICULTIES[game.difficulty].bossHealth;
      $('wave-progress').value = boss?.health ?? 0;
      $('wave-progress').setAttribute('aria-label', 'Onyx Sleet health');
    }
  }
  $('wave-banner').hidden = !inField || tutorial || waveBannerTime <= 0;
  $('mission-time').textContent = formatTime(game.time);
  const instruction = getTrainingInstruction(game);
  const learned = {
    red: game.mode !== 'training' || game.trainingStep > 1 || game.trainingCombatPhase === 'pulse',
    blue: game.mode !== 'training' || game.trainingStep >= 2,
    green: game.mode !== 'training' || game.trainingStep >= 3,
  };
  const shortName = Object.fromEntries([...ASSET_DEFINITIONS, CORE_DEFINITION].map((asset) => [asset.id, asset.shortName]));
  for (const role of Object.keys(ROLES)) {
    const remaining = game.abilityCooldowns[role];
    $(`${role}-command`).hidden = !learned[role];
    const destination = role === 'red' ? null : game.selectedAssetId ?? getSuggestedSupportTarget(game, role);
    const healthy = role === 'green' && getTargetInfo(game, destination).health >= 100;
    const distant = role === 'red' && !hasPulseTarget();
    $(`${role}-cooldown`).textContent = remaining > 0 ? `${Math.ceil(remaining)}s` : healthy ? 'Healthy' : distant ? 'Close in' : role === 'red' ? 'Ready' : shortName[destination];
    $(`${role}-command`).disabled = game.status !== 'running' || remaining > 0 || healthy || distant;
    if (role !== 'red') $(`${role}-command`).title = `${role === 'blue' ? 'Shield' : 'Repair'} ${shortName[destination]}. Select an asset to override.`;
  }
  for (const asset of [{ id: 'core', health: game.core }, ...game.assets]) {
    const attackers = game.enemies.filter((enemy) => enemy.attacking && enemy.targetId === asset.id);
    const button = document.querySelector(`[data-asset="${asset.id}"]`);
    button.hidden = asset.id !== 'core' && !getActiveAssets(game).some((active) => active.id === asset.id);
    const attackLabel = button.querySelector('.asset-attack');
    attackLabel.hidden = !attackers.length;
    attackLabel.textContent = attackers.length > 1 ? `${attackers.length} ACTIVE ATTACKS` : attackers.length ? {
      ttp: 'ACTIVE SCAN', ioc: 'PASSWORD SPRAY', swarm: 'EXPLOIT ATTACK', shell: 'WEB SHELL LINK', boss: 'PROXY ASSAULT',
    }[attackers[0].type] : '';
    for (const button of document.querySelectorAll(`[data-asset="${asset.id}"]`)) {
      button.querySelector('b').textContent = `${Math.ceil(asset.health)}%`;
      button.querySelector('.meter i').style.width = `${asset.health}%`;
      button.setAttribute('aria-pressed', String(game.selectedAssetId === asset.id));
      button.classList.toggle('shielded', game.shields[asset.id].strength > 12 && game.shields[asset.id].time > 0);
      button.title = `${getTargetInfo(game, asset.id).name}: ${Math.ceil(asset.health)}% integrity, ${Math.ceil(game.shields[asset.id].strength)} shield. Click to choose a Shield or Repair destination; pause to inspect.`;
      button.classList.toggle('warning', asset.health < 40 || game.enemies.some((enemy) => enemy.attacking && enemy.targetId === asset.id && enemy.attackTimer < 2));
    }
  }
  const datacenter = getDatacenterStatus(game);
  $('health-caption').textContent = game.chamber === 'duel' ? 'CORE UPLINK' : 'DATACENTER HEALTH';
  $('health-value').textContent = `${Math.ceil(datacenter.health)}%`;
  $('health-meter').style.width = `${datacenter.health}%`;
  $('health-status').textContent = datacenter.health >= 100 ? 'All systems online' : `${shortName[datacenter.id]} needs repair`;
  $('health-value').closest('.health-card').classList.toggle('warning', datacenter.health < 40);
  $('health-value').closest('.health-card').hidden = tutorial && game.trainingStep < 2;
  $('swarm-command').hidden = game.mode === 'training' && game.trainingStep < 4;
  $('swarm-cooldown').textContent = game.swarmRemaining > 0 ? `24 / ${Math.ceil(game.swarmRemaining)}s` : game.swarmCooldown > 0 ? `${Math.ceil(game.swarmCooldown)}s` : '24 allies';
  $('swarm-command').disabled = game.status !== 'running' || game.swarmCooldown > 0;
  $('auto-attack').firstChild.textContent = `${game.autoAttack ? 'On' : 'Off'} `;
  $('auto-attack').setAttribute('aria-pressed', String(game.autoAttack));
  $('weapon-state').hidden = !game.overheated;
  $('weapon-state').textContent = 'Cooling';
  $('heat-meter').style.width = `${game.heat}%`;
  $('pause').firstChild.textContent = game.status === 'paused' ? 'Resume ' : 'Pause ';
  $('hero-action').textContent = game.mode === 'training' && game.trainingStep === 0 ? 'Follow the light' : game.movePath.length ? 'Moving' : game.focusTargetId !== null ? 'Red focus' : 'Click an intruder';
  $('hold-red').hidden = game.focusTargetId === null;
  $('training-panel').hidden = !tutorial || $('intel-dialog').open || $('feedback-dialog').open;
  document.querySelector('.asset-rail').hidden = tutorial && game.trainingStep < 2;
  $('training-title').textContent = instruction.title;
  $('training-copy').textContent = instruction.text;
  $('training-step-count').textContent = game.trainingStep < 6 ? `${game.trainingStep + 1} / 6` : 'COMPLETE';
  $('deploy-from-training').hidden = game.trainingStep !== 6;
  [...$('tutorial-progress').children].forEach((dot, index) => {
    dot.classList.toggle('done', index < game.trainingStep);
    dot.classList.toggle('current', index === game.trainingStep);
  });
  for (const id of ['training-marker', 'red-command', 'blue-command', 'green-command', 'swarm-command', 'pause', 'intel-resume', 'deploy-from-training']) $(id).classList.remove('tutorial-cue');
  for (const label of enemyLabels.values()) label.classList.remove('tutorial-cue');
  if (tutorial) {
    const cue = game.trainingStep === 0 ? 'training-marker'
      : game.trainingStep === 1 && game.trainingCombatPhase === 'pulse' ? 'red-command'
        : game.trainingStep === 2 && game.teamOrders.blue.time <= 0 ? 'blue-command'
          : game.trainingStep === 3 ? 'green-command'
            : game.trainingStep === 4 && !game.trainingSwarmUsed ? 'swarm-command'
              : game.trainingStep === 5 && game.status === 'running' ? 'pause'
                : game.trainingStep === 5 && $('intel-dialog').open ? 'intel-resume'
                  : game.trainingStep === 6 ? 'deploy-from-training' : null;
    if (cue) $(cue).classList.add('tutorial-cue');
    if ((game.trainingStep === 1 && game.trainingCombatPhase === 'mark') || (game.trainingStep === 5 && game.status === 'paused')) {
      for (const label of enemyLabels.values()) label.classList.add('tutorial-cue');
    }
  }
  $('story-panel').hidden = !inField || game.mode === 'training' || game.status === 'paused' || $('intel-dialog').open || $('help-dialog').open || $('feedback-dialog').open;
  if (!$('story-panel').hidden) {
    const beat = getMissionBeat(game);
    $('story-panel').dataset.speaker = beat.speaker.toLowerCase();
    $('story-panel').dataset.beat = beat.id;
    $('story-speaker').textContent = beat.speaker;
    $('story-title').textContent = beat.title;
    $('story-line').textContent = beat.line;
    $('story-hint').textContent = beat.hint;
    if (beat.id !== previousBeat) {
      if (previousBeat) sound.cue('chapter');
      previousBeat = beat.id;
    }
  }
  updateInspector();
  dirty = false;
}

function renderDebrief() {
  const won = game.status === 'won';
  $('result-insight').textContent = getDebriefInsight(game);
  const compromised = game.assets.find((asset) => asset.health <= 0);
  $('result-label').textContent = won ? 'PLAYBOOK COMPLETE / CALDOVA SOC' : 'DEBRIEF / EVERY RESPONSE IS A LESSON';
  $('result-title').textContent = won ? 'CALDOVA IS SECURE.' : 'REGROUP. ADAPT. RETURN.';
  $('result-description').textContent = won
    ? 'The chain is broken. Caldova stays online. That was your call, Kadji.'
    : compromised ? `${compromised.name} fell. Shield it early; cut off its attacker.`
      : 'The core fell. Pause, protect it, and break the next attack path.';
  $('result-red').textContent = `${game.stats.playerKills} YOU / ${game.stats.teamKills} TEAM`;
  $('result-blue').textContent = `${Math.round(game.stats.shielded)} POINTS`;
  $('result-green').textContent = `${Math.round(game.stats.repaired)} POINTS`;
  $('result-blue-detail').textContent = game.stats.shielded > 0 ? 'Shielding absorbed incoming damage and bought time to respond.' : 'Shields stood ready. No incoming damage needed interception.';
  $('result-green-detail').textContent = game.stats.repaired > 0 ? 'Restored critical-service integrity.' : 'Standing by. Your services needed no repairs.';
  $('result-time').textContent = formatTime(game.time);
  $('result-health').textContent = `${Math.ceil(Math.min(game.core, ...game.assets.map((asset) => asset.health)))}%`;
  $('result-shots').textContent = game.shotsFired.toLocaleString('en-US');
  $('result-ttps').replaceChildren(...game.stats.ttps.map((ttp) => {
    const chip = document.createElement('span');
    const threat = Object.values(THREATS).find((entry) => entry.ttp === ttp);
    chip.textContent = `${ttp} / ${threat.technique}`;
    return chip;
  }));
}

function frame(now) {
  if (canvas.dataset.renderState === 'error') return;
  const dt = getFrameDelta(now, lastTime);
  lastTime = now;
  const visualDt = game.status === 'paused' ? 0 : dt;
  sound.setPaused(game.status === 'paused' || document.hidden);
  if (!reducedMotion) visualTime += visualDt;
  if (game.status === 'running' && !titleOpen) {
    const { forward, strafe } = getMovementInput(keys);
    if (forward || strafe) {
      game.movePath = []; game.moveTarget = null; game.chaseTargetId = null;
      const length = Math.hypot(forward, strafe);
      const dx = (strafe - forward) / Math.SQRT2 / length * dt * 6;
      const dz = (-forward - strafe) / Math.SQRT2 / length * dt * 6;
      moveActor(game.player, dx, dz);
      game.player.yaw = Math.atan2(dx, dz);
    }
    tickGame(game, dt);
    if (game.mode === 'mission') {
      if (game.chamber !== previousChamber || game.wave !== previousWave || (game.nextWave > 0 && !previousResting)) {
        const cleared = game.nextWave > 0;
        $('wave-banner-title').textContent = game.chamber === 'duel' ? 'FINAL DUEL' : cleared ? `WAVE ${game.wave} CLEAR` : `WAVE ${game.wave} / ${FINAL_WAVE}`;
        $('wave-banner-copy').textContent = game.chamber === 'duel' ? 'Cut the directing signal.' : cleared ? 'Regroup. Repair. Get ready.' : `${getActiveAssets(game).length} servers + Perception Core / ${getWaveProgress(game).total} threats`;
        waveBannerTime = 2.6;
        dirty = true;
        sound.cue('chapter');
      }
      previousWave = game.wave;
      previousResting = game.nextWave > 0;
      previousChamber = game.chamber;
    }
    waveBannerTime = Math.max(0, waveBannerTime - dt);
    if (game.mode === 'mission' && game.wave === 1 && game.spawnedThisWave >= 2 && !openingAnnounced) {
      openingAnnounced = true;
      sound.cue('chapter');
    } else if (game.mode === 'mission' && game.kills > previousKills) {
      showNotice(game.kills - previousKills > 1 ? 'CLUSTER CONTAINED' : 'THREAT CONTAINED', 1.5);
    }
    previousKills = game.kills;
    if (game.playerShots.length) sound.cue('shot');
    if (game.shieldEvents.length) sound.cue('shield');
    if (game.damageEvents.length) {
      sound.cue('hit');
      cameraTrauma = Math.max(cameraTrauma, 0.12);
    }
    for (const action of game.playerShots) combatEffects.shot(action, 0xffa696);
    for (const action of game.swarmActions) combatEffects.shot(action, ROLES[action.role].color, action.role);
    for (const action of game.threatActions) combatEffects.shot(action, THREATS[action.type].color);
  }
  if (titleOpen) titleWorld.update(visualTime, visualDt);
  else syncActors(visualDt);
  datacenterFloor.visible = game.chamber !== 'duel';
  duelWorld.group.visible = game.chamber === 'duel';
  if (game.status === 'awaiting-duel' && !$('duel-entry').open) { keys.clear(); $('duel-entry').showModal(); }
  const desired = titleOpen
    ? new THREE.Vector3(game.player.x - 2, 0, game.player.z + 2)
    : game.chamber === 'duel' ? new THREE.Vector3()
    : game.mode === 'training' && [2, 3].includes(game.trainingStep)
      ? new THREE.Vector3(0, 0, -4)
      : new THREE.Vector3(game.player.x * 0.5, 0, game.player.z * 0.5);
  cameraTarget.lerp(desired, reducedMotion ? 1 : 1 - Math.exp(-visualDt * 4));
  cameraTrauma = Math.max(0, cameraTrauma - visualDt * 0.6);
  const shotOffset = reducedMotion ? new THREE.Vector3() : new THREE.Vector3(Math.sin(visualTime * 78) * cameraTrauma, 0, Math.cos(visualTime * 64) * cameraTrauma);
  positionIsometricCamera(camera, cameraTarget.clone().add(shotOffset));
  environment.update(visualTime, reducedMotion ? 0 : visualDt, game.assets, game.core, game);
  if (game.chamber !== 'duel') environment.revealHero(camera, hero.position, visualDt);
  combatEffects.update(visualDt);
  updateWorldLabels();
  if (noticeTime > 0 && game.status !== 'paused') {
    noticeTime = Math.max(0, noticeTime - dt);
    if (noticeTime === 0) $('notice').textContent = '';
  }
  if (game.status !== previousStatus && ['won', 'lost'].includes(game.status)) {
    sound.cue(game.status === 'won' ? 'win' : 'lose');
    renderDebrief();
    dirty = true;
  }
  previousStatus = game.status;
  if (dirty || now - lastUiTime > 100) { updateUI(); lastUiTime = now; }
  const drawScene = titleOpen ? titleWorld.scene : scene;
  const drawCamera = titleOpen ? titleWorld.camera : camera;
  if (composer) {
    scenePass.scene = drawScene;
    scenePass.camera = drawCamera;
    composer.render();
  } else renderer.render(drawScene, drawCamera);
  if (canvas.dataset.renderState === 'loading') {
    const gl = renderer.getContext();
    const error = gl.getError();
    if (error !== gl.NO_ERROR) {
      reportSceneFailure('The browser could not draw the 3D SOC. Enable hardware acceleration or try another WebGL2-capable browser.', new Error(`WebGL error ${error}`));
      return;
    }
    canvas.dataset.renderState = 'ready';
    $('scene-loading').hidden = true;
    $('train').disabled = false;
    $('deploy').disabled = false;
    $('practice').disabled = false;
    $('help-tutorial').disabled = false;
  }
  requestAnimationFrame(frame);
}
updateUI();
requestAnimationFrame(frame);
