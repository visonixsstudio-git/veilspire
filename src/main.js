import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { World } from './world/World.js';
import { CASTLE_PLATEAU, drawnHeight } from './world/Terrain.js';
import { Player } from './player/Player.js';
import { ThirdPersonCamera } from './player/ThirdPersonCamera.js';
import { SpellSystem } from './combat/SpellSystem.js';
import { EnemyManager } from './combat/Enemies.js';
import { HollowWarden } from './combat/Boss.js';
import { HUD } from './ui/HUD.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { NPCManager } from './world/NPCs.js';
import { Collectibles } from './world/Collectibles.js';
import { PropManager } from './world/Props.js';
import { Weather } from './world/Weather.js';
import { frostAt } from './world/frostpeak/mountain.js';
import { Warmth } from './systems/Warmth.js';
import { ColdGauge } from './ui/ColdGauge.js';
import { Slumber } from './ui/Slumber.js';
import { Footprints } from './world/Footprints.js';
import { QuestLog } from './quests/QuestLog.js';
import { QUESTS } from './quests/quests.js';
import { QuestTracker } from './ui/QuestTracker.js';
import { JournalPanel } from './ui/JournalPanel.js';
import { questsFrom, villagerTree } from './quests/villagerTalk.js';
import { QuestMarks } from './world/QuestMarks.js';
import { Progression } from './systems/Progression.js';
import { Inventory } from './systems/Inventory.js';
import { WorldState } from './systems/WorldState.js';
import { Karma } from './systems/Karma.js';
import { Autosave, placeName } from './systems/Autosave.js';
import { activeSlot, eraseSlot, openSlot, slotInfo } from './systems/SaveStore.js';
import { Profiler } from './core/Profiler.js';
import { Equipment, GEAR } from './systems/Equipment.js';
import { Caches } from './world/Caches.js';
import { ShopPanel } from './ui/ShopPanel.js';
import { DialogueRunner, MAELIS_TREE } from './systems/DialogueTree.js';
import { DialoguePanel } from './ui/DialoguePanel.js';
import { CharacterPanel } from './ui/CharacterPanel.js';
import { MobileControls } from './ui/MobileControls.js';
import { TitleScreen } from './ui/TitleScreen.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { settings } from './systems/Settings.js';
import { KeyBindings } from './core/KeyBindings.js';
import { KINDS, dropsFrom } from './combat/kinds.js';
import { Bestiary } from './systems/Bestiary.js';
import { LightPool, LIT } from './core/LightPool.js';
import { labelKeys } from './ui/KeysPanel.js';
import { prefersTouchLayout } from './util/deviceProfile.js';
import { Minimap } from './ui/Minimap.js';
import { LANDMARKS } from './ui/mapSheets.js';
import { Plants } from './world/Plants.js';

// Recording a trailer scene must neither load a save nor write one
const capturing = import.meta.env.DEV
  && new URLSearchParams(window.location.search).has('capture');

const container = document.getElementById('app');
const engine = new Engine(container);
const bindings = new KeyBindings(settings);
engine.input.bindings = bindings;
const mobile = new MobileControls(container, engine.input);

const world = new World(engine.scene);
const player = new Player(engine.scene, world, engine.input, engine.camera);
const camera = new ThirdPersonCamera(engine.camera, player, world, engine.input);
const spells = new SpellSystem(engine.scene, world, player, engine.camera, engine.input);
const hud = new HUD(container, player, world.sky, spells);
const enemies = new EnemyManager(engine.scene, world, player, spells, hud);
spells.enemies = enemies;
player.world = world; // for respawn ground lookup
const audio = new AudioEngine();
spells.audio = audio;
world.settlements.spells = spells; // ruin puzzle uses spell VFX/audio
player.audio = audio;
hud.camera = engine.camera;
const worldState = new WorldState();
const npcs = new NPCManager(engine.scene, world, worldState);
hud.npcs = npcs;

// Karma: raising a wand on the valley's own people has a price, and past a
// point it cannot be paid off. NPCs fight back through the enemy bolt system,
// so ward, parry and lock-on all work against them unchanged.
const karma = new Karma();
npcs.karma = karma;
hud.karma = karma;
spells.karma = karma;
spells.bystanders = npcs;
// The two exclusive spells announce themselves, since which one you have is
// the consequence of how the whole run has been played
spells.onOathlight = (purity) => {
  hud.banner('OATHLIGHT', purity > 0.99
    ? 'Unclouded — the light answers in full'
    : 'The light answers, dimmed by what you have done');
  audio.castWhoosh(2.4);
};
spells.onBloodtithe = (sin, drained) => {
  hud.toast(drained > 0 ? 'The tithe is paid' : 'Nothing near enough to take');
  audio.castWhoosh(0.28);
};
for (const n of npcs.npcs) {
  n.combat = enemies;
  n.onHarmed = (npc, dmg, wasCalm) => {
    karma.sin(wasCalm ? 9 : 2.5, 'struck a bystander');
    if (wasCalm) hud.toast(karma.outlawed ? 'They will not forget this' : 'You struck an innocent');
  };
  n.onSlain = (npc) => {
    karma.sin(30, 'killed a bystander');
    hud.toast(`${npc.displayName.toLowerCase()} falls`);
    audio.impact(1.2, npc.position);
  };
}
karma.onOutlawed = () => {
  hud.banner('OUTLAWED', 'Word runs ahead of you now — the valley draws first');
  audio.impact(1.6);
  spells.onShake?.(0.5);
};
karma.onTierChange = (tier, prev) => {
  if (tier.name !== 'clear' && tier.name !== 'outlawed') hud.toast(`Standing: ${tier.label.toLowerCase()}`);
  else if (tier.name === 'clear' && prev !== 'clear') hud.toast('Your name is clean again');
};
player.onRespawn = () => {
  warmth.reset();
  karma.resetInfamy();
  spells.lockTarget = null;
  engine.input.releaseVirtualKeys();
  hud.banner('RETURNED TO THE GATE', 'Infamy cleared — level, talents and gear retained');
};
const collectibles = new Collectibles(engine.scene, world, player, spells, audio);
hud.collectibles = collectibles;
const props = new PropManager(engine.scene, world);
spells.props = props;
// Hand-placed caches: the gear the shop will never stock
const caches = new Caches(engine.scene, world, spells, audio);
caches.onOpened = () => autosave.mark();
const plants = new Plants(engine.scene, world, spells, audio);
plants.onHarvest = (node) => {
  hud.toast(`Gathered ${node.itemId === 'emberCap' ? 'Ember Cap' : 'Frost Leaf'}`);
};
const boss = new HollowWarden(engine.scene, world, spells, enemies);
if (worldState.has('bossFelled')) boss.retire();
else enemies.enemies.push(boss); // spells and lock-on treat it as an enemy
hud.boss = boss;
const progression = new Progression(player);
const inventory = new Inventory(player);
const charPanel = new CharacterPanel(
  container, progression, player, collectibles, engine.input, inventory);
charPanel.caches = caches;
inventory.onMessage = (msg) => hud.toast(msg);
const equipment = new Equipment(player);
charPanel.equipment = equipment;
progression.equipment = equipment;
progression.apply(); // fold gear into the mods now that it exists
const shop = new ShopPanel(container, inventory, equipment, player);
// Robes restyle the character for real
equipment.onRobeChange = (g) => player.model.setPalette({ robe: g.robe, trim: g.trim });
equipment.onEquip = () => progression.apply(); // and what it does counts from now on
// Every new piece is a collection milestone worth calling out
equipment.onFound = (g) => {
  const c = equipment.collection;
  hud.banner(g.name.toUpperCase(), `Gear ${c.owned}/${c.total} — press ${bindings.name('KeyI')} to wear it`);
};
equipment.onRobeChange(GEAR[equipment.equipped.robe]); // wear the saved robe

// Branching conversations with the professor
const dialogue = new DialogueRunner({
  worldState, inventory, progression, hud, equipment, player, quests: null,
});
const dialoguePanel = new DialoguePanel(container, dialogue, engine.input);
hud.progression = progression;

// XP flows from every source of accomplishment; the work the valley wanted
// done also earns virtue, which quietly burns infamy back down
collectibles.onCollect = () => {
  progression.addXp(25, 'shard');
  karma.praise(1.5, 'shard');
};
progression.onLevelUp = (lvl) => {
  autosave.mark();
  hud.banner(`LEVEL ${lvl}`, `A talent point awaits — press ${bindings.name('KeyI')}`);
  audio.castWhoosh(1.8);
};
progression.onXp = (amt) => hud.floatXp(amt);
const weather = new Weather(engine.scene, engine.camera, audio);
const warmth = new Warmth(player);
player.warmth = warmth;
const coldGauge = new ColdGauge(document.getElementById('hud'), warmth);
const { cairns } = world.frostpeak;
const { catacombs } = world;
weather.onSquall = () => hud.toast('The wind is getting up — find a fire');
warmth.onStage = (stage, colder) => {
  if (!colder) return;
  if (stage === 'cold') hud.toast('The cold is getting through your robes');
  if (stage === 'freezing') hud.toast('You cannot feel your hands');
  if (stage === 'frozen') hud.banner('FREEZING', 'Light a fire, or get down off the mountain');
};
const slumber = new Slumber(container);
const footprints = new Footprints(engine.scene, drawnHeight);
player.onStep = (surface) => {
  if (surface === 'snow') footprints.add(player.position, player.facing);
};

// Up or down the stair under the graveyard
player.onNoRoomToFly = () => hud.toast('There is no room for a broom down here');
function takeStair({ to }) {
  const down = catacombs.isInside(to);
  slumber.sleep(down ? 'Down, and further down' : 'Up, into the air', () => {
    player.position.set(to.x, world.groundHeight(to.x, to.z), to.z);
    player.velocity.set(0, 0, 0);
    player.facing = to.facing;
    player.flying = false;
    camera.snapToPlayer();
    spells.lockTarget = null;
    autosave.mark();
  }, () => { if (down) hud.banner('THE CATACOMBS', 'Mind the ones who are not resting'); });
}

catacombs.carvings.onRead = (carving) => {
  if (carving.id === 'founders') worldState.set('foundersRead');
  progression.addXp(20, 'carving');
  autosave.mark();
};

const { lock } = catacombs;
lock.onLit = (fire, burning) => {
  autosave.mark();
  audio.castWhoosh(0.5 + burning * 0.15, fire.position);
  if (lock.ready) hud.banner('FOUR FIRES', 'Somewhere to the west, a chain goes slack');
  else hud.toast(`The ${fire.called} holds`);
};
lock.onWrong = (fire) => {
  autosave.mark();
  audio.impact(0.9, fire.position);
  hud.toast('Not in that order — every fire goes out');
};
lock.onStuck = () => {
  audio.impact(0.5, lock.chainAt);
  hud.toast('It gives a little, and no more');
};
lock.onOpened = () => {
  worldState.set('foundersGate');
  autosave.mark();
  audio.impact(1.4);
  spells.onShake?.(0.35);
  hud.banner('THE GATE LIFTS', 'The Long Gallery is open, north of the hall');
  progression.addXp(150, 'gate');
};

catacombs.spikes.onSnap = (at) => audio.impact(0.45, at);
catacombs.spikes.onBite = () => {
  player.takeDamage(24);
  spells.onShake?.(0.25);
};

// A bed for the night. Whoever is still being chased is not going to sleep.
const MORNING = 7;
function sleepUntilMorning() {
  const hunted = enemies.enemies.some((e) => !e.dead
    && ['fight', 'aggro'].includes(e.state) && e.position.distanceTo(player.position) < 45);
  if (hunted) {
    hud.toast('Not with that outside');
    return;
  }
  slumber.sleep('You sleep like a stone', () => {
    world.sky.timeOfDay = MORNING;
    world.sky.refreshEnvironment(engine.renderer);
    player.health = player.maxHealth;
    player.mana = player.maxMana;
    warmth.reset();
    autosave.mark();
  }, () => hud.toast('Morning, and nothing hurts'));
}
cairns.onLit = (cairn) => {
  autosave.mark();
  hud.banner(cairn.name.toUpperCase(), cairn.great
    ? 'They can see it from Mirefall'
    : `Lit — ${cairns.lit} of ${cairns.all.length} fires on the mountain`);
  audio.castWhoosh(0.6, cairn.position);
  if (cairn.great) worldState.set('summitLit');
  progression.addXp(cairn.great ? 150 : 40, 'cairn');
};
const quests = new QuestLog(QUESTS, {
  worldState,
  inventory,
  found: {
    shard: () => collectibles.collected,
    cache: () => caches.found,
    cairn: () => cairns.lit,
    carving: () => catacombs.carvings.found,
  },
});
player.maxMana += quests.manaEarned;
dialogue.ctx.quests = quests; // conversations accept quests and report them
const tracker = new QuestTracker(container, quests);
npcs.quests = quests; // so students can talk about what you have done
const questMarks = new QuestMarks(engine.scene, npcs, quests);
const bestiary = new Bestiary();
bestiary.onMet = (kind) => hud.toast(`New in your journal: ${KINDS[kind].name}`);
bestiary.onLearned = (kind) => hud.toast(`You know more about the ${KINDS[kind].name.toLowerCase()}`);
const journal = new JournalPanel(container, quests, npcs, engine.input, bestiary);
const minimap = new Minimap(container, {
  player, quests, npcs, enemies,
  caches, collectibles, plants, cavern: world.cavern, cairns, carvings: catacombs.carvings,
});
// Every system has read its part of the save by now, so the player can be put
// back with the health and mana those parts add up to
const autosave = new Autosave({ player, sky: world.sky, landmarks: LANDMARKS });
autosave.onBeforeSave = () => karma.save();
autosave.onSaved = () => hud.showSaved();
if (!capturing && autosave.restore()) camera.snapToPlayer();
// Closing the tab, or a phone putting the browser to sleep
window.addEventListener('pagehide', () => autosave.save());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autosave.save();
});
quests.onAccepted = (quest) => {
  hud.banner(quest.title.toUpperCase(), quest.kind === 'main' ? 'A new chapter' : 'A new side quest');
  audio.castWhoosh(1.3);
};
quests.onProgress = (quest, { text, have, need }) => {
  hud.toast(need > 1 ? `${text}  ${have} / ${need}` : `✓ ${text}`);
};
quests.onReady = (quest) => {
  hud.toast(quest.returnText);
  audio.castWhoosh(1.7);
};
quests.onFinished = (quest) => {
  const { reward } = quest;
  hud.banner('QUEST COMPLETE', quest.title);
  if (reward.mana) {
    player.maxMana += reward.mana;
    player.mana = player.maxMana;
  }
  if (reward.crowns) inventory.addCrowns(reward.crowns);
  for (const [id, n] of Object.entries(reward.items ?? {})) inventory.add(id, n);
  if (reward.gear) equipment.grant(reward.gear);
  if (reward.virtue) karma.praise(reward.virtue, 'quest');
  if (reward.xp) progression.addXp(reward.xp, 'quest');
  autosave.mark();
};
boss.onPhase = (p) => hud.banner('THE WARDEN WAKES', `Phase ${p} — the heartwood burns`);
boss.onFinisherReady = () => hud.toast(`The Warden is broken — press ${bindings.name('KeyF')}`);
boss.onDefeated = () => {
  autosave.mark();
  hud.banner('WARDEN FELLED', 'The deep wood exhales');
  progression.addXp(600, 'boss');
  karma.praise(25, 'boss');
  inventory.add('aetherDust', 3);
  worldState.set('bossFelled');
  bestiary.fell('boss');
};
// What the player has already done to the world stays done
if (worldState.has('ringAwakened')) world.settlements.restoreSolved();
if (worldState.has('chestLooted')) world.cavern.restoreLooted();
world.settlements.onSolved = () => {
  autosave.mark();
  hud.banner('THE RING AWAKENS', 'Something long sealed stirs beneath the stones');
  progression.addXp(200, 'puzzle');
  karma.praise(12, 'ring');
  worldState.set('ringAwakened');
};
enemies.onEnemyKilled = (enemy) => {
  const { xp, virtue, crowns } = KINDS[enemy.kind];
  progression.addXp(xp, 'kill');
  karma.praise(virtue, 'cleared a fiend');
  worldState.recordKill();
  bestiary.fell(enemy.kind);
  // Reagent drops feed the brewing loop
  for (const [id, n] of Object.entries(dropsFrom(enemy.kind))) inventory.add(id, n);
  inventory.addCrowns(crowns);
  // Last, so that quest progress is the message left on screen
  quests.record('kill', enemy.kind, { hour: world.sky.timeOfDay });
};

enemies.onCampCleared = (camp) => {
  hud.banner(camp.name.toUpperCase(), `Cleared — ${camp.purse} crowns among the ${camp.buried ? 'bones' : 'roots'}`);
  audio.castWhoosh(0.6, camp.position);
  progression.addXp(camp.xp, 'camp');
  inventory.addCrowns(camp.purse);
  // The dead are not camping
  if (!camp.buried) quests.record('clear', 'camp', { hour: world.sky.timeOfDay });
  autosave.mark();
};

// Title screen. Every system read its save while it was being built, so taking
// up a different slot means loading the page again; a note left in the session
// skips the title on the way back in.
const SKIP_TITLE = 'veilspire.skipTitle';
const bootedFresh = slotInfo(activeSlot()).empty;

function startPlaying() {
  title.close();
  engine.input.setMenuOpen(false);
  engine.input.suspended = false;
  autosave.start();
}

function reloadInto(slot) {
  openSlot(slot);
  try { sessionStorage.setItem(SKIP_TITLE, '1'); } catch { /* shows the title again */ }
  window.location.reload();
}

bindings.onChange = () => labelKeys(container, bindings);
labelKeys(container, bindings);

const settingsPanel = new SettingsPanel(container, settings, {
  bindings,
  needsReload: () => prefersTouchLayout() !== mobile.enabled,
  onReload() {
    if (title.open) { window.location.reload(); return; }
    autosave.save();
    reloadInto(activeSlot());
  },
});

const title = new TitleScreen(container, {
  onSettings: () => settingsPanel.show(),
  onContinue(slot) {
    if (slot !== activeSlot()) { reloadInto(slot); return; }
    startPlaying();
    engine.input.lockPointer();
  },
  onNew(slot) {
    eraseSlot(slot);
    if (slot !== activeSlot() || !bootedFresh) { reloadInto(slot); return; }
    startPlaying();
    engine.input.lockPointer();
  },
});

function shouldSkipTitle() {
  try {
    const skip = sessionStorage.getItem(SKIP_TITLE) === '1';
    sessionStorage.removeItem(SKIP_TITLE);
    return skip;
  } catch { return false; }
}

if (!capturing) {
  if (shouldSkipTitle()) {
    startPlaying();
  } else {
    title.show();
    engine.input.setMenuOpen(true);
  }
}

const pause = new PauseMenu(container, {
  onResume: resumeGame,
  onSettings: () => settingsPanel.show(),
  onQuit() {
    autosave.save();
    window.location.reload(); // which comes back to the title
  },
});

const panelOpen = () => slumber.asleep || dialogue.active || shop.open || charPanel.open || journal.open;

function pauseGame() {
  if (title.open || pause.open || capturing) return;
  autosave.save();
  engine.paused = true;
  engine.input.suspended = true;
  engine.input.setMenuOpen(true);
  mobile.update(); // let go of the stick
  audio.setPaused(true);
  pause.show(placeName(player.position.x, player.position.z, LANDMARKS));
  if (document.pointerLockElement) document.exitPointerLock();
}

function resumeGame() {
  pause.hide();
  engine.paused = false;
  engine.input.setMenuOpen(false);
  audio.setPaused(false);
  engine.input.lockPointer();
}

// Escape and switching windows both take the mouse away without telling the
// game anything else. Panels let go of it on purpose, so those do not count.
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && !panelOpen()) pauseGame();
});

const titleFocus = new THREE.Vector3(CASTLE_PLATEAU.x, 0, CASTLE_PLATEAU.z);
titleFocus.y = world.groundHeight(titleFocus.x, titleFocus.z);

// Behind the title the valley goes on with its weather, and nothing else
function updateTitle(dt, elapsed) {
  if (settingsPanel.open) settingsPanel.update(engine.input);
  else title.update(engine.input);
  engine.input.suspended = true;
  weather.update(dt, elapsed);
  world.update(dt, elapsed, weather, titleFocus);
  world.sky.setFocus(titleFocus);
  audio.update(dt, 1);
}

// A slow drift from side to side, looking up the approach at the academy
function frameTitle(elapsed) {
  const angle = 0.25 + Math.sin(elapsed * 0.045) * 0.5;
  const x = titleFocus.x + Math.sin(angle) * 125;
  const z = titleFocus.z + Math.cos(angle) * 125;
  const y = Math.max(titleFocus.y + 14, world.groundHeight(x, z) + 12);
  engine.camera.position.set(x, y, z);
  engine.camera.lookAt(titleFocus.x, titleFocus.y + 22, titleFocus.z);
}

const listenerDir = new THREE.Vector3();

// Profiler + adaptive quality (F3 toggles the overlay)
const profiler = new Profiler(engine, container);
engine.profiler = profiler;
profiler.onTierChange = (t) => {
  world.vegetation.setQuality({ grass: t.grass, lowDetailTrees: t.grass < 0.6 });
  world.sky.sun.shadow.mapSize.setScalar(t.shadow);
  world.sky.sun.shadow.map?.dispose();
  world.sky.sun.shadow.map = null;
};

// Settings, applied once now and again whenever one changes
const applySetting = {
  volume: (v) => audio.setVolume(v),
  graphics: (v) => profiler.setGraphics(v),
  sensitivity: (v) => { camera.sensitivity = v; },
  invertY: (v) => { camera.invertY = v; },
};
for (const [name, apply] of Object.entries(applySetting)) apply(settings.get(name));
settings.onChange((name, value) => applySetting[name]?.(value));

// Everything that carries a lamp has been built by now
const lights = new LightPool(engine.scene);
spells.lights = lights;

// Finisher cinematic: slow-motion orbit around the killing blow
const cinematic = { active: false, t: 0 };
let trailTimer = 0;

// The broom arrives in a scatter of sparks rather than blinking into being
player.onBroomSummoned = () => {
  spells.spawnBurst(player.position.clone().setY(player.position.y + 0.6),
    26, 4, 0xffd27a, 0.8);
};

// Taking a hit in the air drops you out of the sky
player.onFlightBroken = () => {
  hud.toast('You are thrown from the broom');
  spells.onShake?.(0.3);
  audio.impact(0.8, player.position);
};

// Stripping a body is its own small transgression, on top of the killing
function lootBody(npc) {
  const haul = npc.loot();
  if (!haul) return;
  const named = [];
  if (haul.crowns) inventory.addCrowns(haul.crowns);
  for (const [id, n] of Object.entries(haul.items)) inventory.add(id, n);
  if (haul.gear && equipment.grant(haul.gear)) named.push(GEAR[haul.gear].name);
  spells.spawnBurst(npc.position.clone().setY(npc.position.y + 0.5), 16, 3, 0x8a7a5a, 0.7);
  audio.castWhoosh(0.5);
  hud.toast(named.length ? `Taken: ${named[0]}` : 'You search the body');
  karma.sin(4, 'robbed the dead');
}

// Camera shake: spells feed impulses, camera system applies decay
let shake = 0;
spells.onShake = (amt) => { shake = Math.min(shake + amt, 0.7); };
// A clean parry flashes the word and gives a brief slow-motion beat
let parrySlow = 0;
spells.onCounter = () => {
  hud._counterTimer = 0.75;
  parrySlow = 0.28;
  audio.castWhoosh(2.2, player.position);
};

// Refresh IBL environment as the sky changes (every ~6s real time)
let envTimer = 0;
world.sky.update(0, 0); // prime sky colors before first env bake
world.sky.refreshEnvironment(engine.renderer);

engine.addSystem({
  update(rawDt, elapsed) {
    if (title.open) {
      updateTitle(rawDt, elapsed);
      return;
    }
    // Escape closes an open panel first, and only then pauses
    if (!pause.open && !panelOpen()
        && (engine.input.wasPressed('Escape') || engine.input.wasPressed('KeyP'))) pauseGame();
    else if (settingsPanel.open) settingsPanel.update(engine.input);
    else if (pause.open) pause.update(rawDt, engine.input);
    if (pause.open) return;
    // Slow-mo during the finisher, easing back to normal as it ends
    let dt = rawDt;
    if (cinematic.active) {
      cinematic.t += rawDt;
      dt = rawDt * (cinematic.t < 2.4 ? 0.32 : 1);
      if (cinematic.t > 4.2) cinematic.active = false;
    } else if (parrySlow > 0) {
      parrySlow -= rawDt;
      dt = rawDt * 0.35; // the parry beat
    }
    autosave.update(rawDt);
    weather.indoors = world.castle.isInsideHall(player.position)
      || world.frostpeak.isInside(player.position) || catacombs.isInside(player.position);
    weather.underground = catacombs.isInside(player.position);
    const { x, y, z } = player.position;
    weather.frost = frostAt(x, z, y);
    weather.update(dt, elapsed);
    warmth.update(dt, {
      frost: weather.frost,
      squall: weather.squall,
      fire: cairns.warmthAt(player.position),
      sheltered: weather.indoors,
    });
    coldGauge.update();
    footprints.update(dt, weather.squall * weather.frost);
    karma.update(dt);
    world.update(dt, elapsed, weather, player.position);
    npcs.weatherState = weather.state;
    // LOD follows the camera, not the player — flying pulls the view far back
    npcs.viewPos = engine.camera.position;
    npcs.update(dt, elapsed, world.sky.timeOfDay, player.position);
    collectibles.update(dt, elapsed);
    caches.update(dt, elapsed);
    plants.update(dt, elapsed);
    quests.update(dt, player);
    tracker.update();
    questMarks.update(dt, elapsed);
    minimap.update(dt);
    // One book open at a time
    if (!journal.open) charPanel.update();
    if (!dialogue.active && !shop.open && !charPanel.open) journal.update();

    // Chest: F to open when standing close, showers reagents and a potion
    const cav = world.cavern;
    const nearChest = !cav.looted && player.position.distanceTo(cav.chestPos) < 3.2;
    // A conversation owns the controls, but the world keeps living around it
    engine.input.suspended = panelOpen();
    mobile.update();
    if (dialogue.active) {
      dialoguePanel.update();
      hud.setPrompt(null);
      return;
    }
    // Standing over a body or a cache beats everything else you could be doing
    const body = nearChest ? null : npcs.nearestLootable(player.position);
    const cache = (nearChest || body) ? null : caches.nearest(player.position);
    const plant = (nearChest || body || cache) ? null : plants.nearest(player.position);
    const professor = (body || cache || plant)
      ? null : npcs.availableProfessor(player.position);
    const merchant = (nearChest || body || cache || plant)
      ? null : npcs.nearestMerchant(player.position);
    const villager = (nearChest || body || cache || plant || professor || merchant)
      ? null : npcs.nearestVillager(player.position);
    // Talking to a student takes priority only when nothing else is in reach
    const speaker = (nearChest || body || cache || plant || merchant || villager)
      ? null : npcs.nearestSpeaker(player.position);
    const bed = (nearChest || body || cache || plant || professor || merchant || villager || speaker)
      ? null : world.frostpeak.highrest.nearestBed(player.position);
    const below = (nearChest || body || cache || plant || professor || merchant || villager || speaker || bed)
      ? null : catacombs.reach(player.position);
    const offer = shop.open ? null
      : nearChest ? 'open the warded chest'
      : body ? 'search the body'
      : cache ? 'open the cache'
      : plant ? 'harvest plant'
      : professor ? 'speak with Professor Maelis'
      : merchant ? 'trade with Bramwell'
      : villager ? `speak with ${villager.fullName}`
      : speaker ? 'speak'
      : bed ? 'sleep until morning'
      : below ? below.offer
      : null;
    const cold = offer || shop.open ? null : cairns.nearestCold(player.position)
      ?? lock.nearestCold(player.position);
    hud.setPrompt(offer ? `${bindings.name('KeyF')} — ${offer}`
      : cold ? `${bindings.name('KeyR')} — light the ${cold.called ?? 'cairn'}` : null);
    if (shop.open) {
      if (engine.input.wasPressed('KeyF') || engine.input.wasPressed('Escape')) shop.toggle(false);
    } else if (body && engine.input.wasPressed('KeyF')) {
      lootBody(body);
    } else if (cache && engine.input.wasPressed('KeyF')) {
      caches.open(cache, inventory, equipment);
    } else if (plant && engine.input.wasPressed('KeyF')) {
      plants.harvest(plant, inventory);
    } else if (professor && engine.input.wasPressed('KeyF')) {
      dialogue.start(MAELIS_TREE);
    } else if (merchant && engine.input.wasPressed('KeyF')) {
      // Straight to the wares unless he has something on his mind
      if (questsFrom(merchant.id, quests).length) {
        dialogue.start(villagerTree(merchant.talk, {
          worldState, quests, onTrade: () => shop.toggle(true),
        }));
      } else shop.toggle(true);
    } else if (villager && engine.input.wasPressed('KeyF')) {
      dialogue.start(villagerTree(villager.villager, { worldState, quests }));
    } else if (speaker && engine.input.wasPressed('KeyF')) {
      npcs.converse(speaker);
    } else if (bed && engine.input.wasPressed('KeyF')) {
      sleepUntilMorning();
    } else if (below && engine.input.wasPressed('KeyF')) {
      if (below.stair) takeStair(below.stair);
      else if (below.chain) lock.pull();
      else dialogue.start(catacombs.carvings.read(below.carving));
    }
    if (nearChest && engine.input.wasPressed('KeyF') && cav.open()) {
      worldState.set('chestLooted');
      autosave.mark();
      inventory.add('emberCap', 3);
      inventory.add('frostLeaf', 3);
      inventory.add('aetherDust', 2);
      inventory.add('healPotion', 1);
      progression.addXp(120, 'chest');
      spells.spawnBurst(cav.chestPos.clone().setY(cav.chestPos.y + 1), 40, 5, 0xffd27a, 1.1);
      audio.castWhoosh(1.5);
      hud.banner('WARDED CHEST', 'Reagents and a draught within');
    }
    // Finisher: F when the Warden is broken triggers the cinematic
    if (boss.finisherReady && !boss.finisherPlaying && !boss.dead &&
        engine.input.wasPressed('KeyF') && boss.startFinisher()) {
      cinematic.t = 0;
      cinematic.active = true;
    }
    // Quick-drink: 1 and 2 use the first two potions carried
    if (engine.input.wasPressed('Digit1')) inventory.use(inventory.potions()[0]);
    if (engine.input.wasPressed('Digit2')) inventory.use(inventory.potions()[1]);
    envTimer += dt;
    if (envTimer > 6) {
      envTimer = 0;
      world.sky.refreshEnvironment(engine.renderer);
    }
    player.update(dt);
    spells.update(dt);
    bestiary.update(dt, enemies.enemies, player);
    enemies.update(dt, elapsed); // drives the boss too — it is in the enemy list
    props.update(dt, (p, n, s, c, l) => spells.spawnBurst(p, n, s, c, l), audio, enemies);
    world.sky.setFocus(player.position);
    const elev = world.sky.sunElevation ?? 0.5;
    const underground = catacombs.isInside(player.position);
    const dayness = underground ? 0.5 : Math.max(0, Math.min(1, (elev + 0.05) * 4));
    audio.update(dt, dayness, underground);
    // Flight: rushing air scaled by speed, and a thin ribbon of sparks so the
    // sense of speed reads visually as well as audibly
    const flySpeed01 = player.flying
      ? Math.min(1, Math.hypot(player.velocity.x, player.velocity.z) / 26) : 0;
    audio.setFlightRush(flySpeed01);
    if (flySpeed01 > 0.25) {
      trailTimer -= dt;
      if (trailTimer <= 0) {
        trailTimer = 0.045;
        spells.spawnBurst(player.position.clone().setY(player.position.y + 0.9),
          2, 1.2, 0x9fd8ff, 0.5);
      }
    }
    audio.setListener(engine.camera, engine.camera.getWorldDirection(listenerDir));
    // Cinematic grade follows the hour and the sky
    const duskness = underground ? 0 : Math.max(0, 1 - Math.abs(elev) / 0.28) * (elev > -0.12 ? 1 : 0);
    engine.grading.applyMood(dayness, duskness, weather.cur.dim, Math.min(1, weather.cur.snow));
  },
  lateUpdate(dt, elapsed) {
    if (title.open) {
      frameTitle(elapsed);
      lights.update(dt, engine.camera);
      return;
    }
    if (pause.open) return;
    // Cinematic camera: slow orbit framing the Warden and the player
    if (cinematic.active) {
      const t = cinematic.t;
      const focus = boss.position.clone().setY(boss.position.y + 3.2);
      const ang = Math.atan2(player.position.x - boss.position.x,
        player.position.z - boss.position.z) + t * 0.42;
      const radius = 15 - Math.min(t, 2.4) * 3.4;
      engine.camera.position.set(
        focus.x + Math.sin(ang) * radius,
        focus.y + 3.4 + Math.sin(t * 0.7) * 0.8,
        focus.z + Math.cos(ang) * radius);
      engine.camera.lookAt(focus);
      hud.update(dt);
      return;
    }
    camera.lockTarget = spells.lockTarget;
    camera.update(dt);
    if (shake > 0.001) {
      engine.camera.position.x += (Math.random() - 0.5) * shake;
      engine.camera.position.y += (Math.random() - 0.5) * shake;
      shake *= Math.exp(-8 * dt);
    }
    // Flight widens the lens for a sense of speed
    const wantFov = player.flying ? 68 : 55;
    if (Math.abs(engine.camera.fov - wantFov) > 0.05) {
      engine.camera.fov = THREE.MathUtils.lerp(engine.camera.fov, wantFov, 1 - Math.exp(-3 * dt));
      engine.camera.updateProjectionMatrix();
    }
    // Underwater: deep teal fog swallows the view
    if (engine.camera.position.y < world.waterLevel) {
      engine.scene.fog.color.setHex(0x0d3540);
      engine.scene.fog.density = 0.045;
    }
    lights.update(dt, engine.camera);
    if (engine.input.wasPressed('F3')) profiler.toggle();
    // Pointer lock swallows clicks on the HUD, so '?' does the same job as
    // the button without having to leave the game first
    if (engine.input.wasPressed('Slash')) hud.toggleHelp();
    profiler.render({
      objects: engine.scene.children.length,
      lights: `${LIT}/${lights.lamps.length}`,
      instanced: world.vegetation.treeLodNear.length + world.vegetation.treeLodFar.length,
      grass: world.vegetation.grass.count,
      props: props.props.filter((p) => !p.broken).length,
      enemies: enemies.enemies.filter((e) => !e.dead).length,
    });
    hud.update(dt);
  },
});

engine.start();

if (import.meta.env.DEV) {
  // Fixed camera poses for __game.probe(): the views whose cost actually
  // matters — the approach, the courtyard, the hall, deep forest, the village.
  const PROBE_VIEWS = [
    ['approach', [6, 22, -40], [0, 24, -120]],
    ['court', [2, 32, -95], [-20, 26, -125]],
    ['hall', [-30, 28, -112], [-30, 26, -132]],
    ['forest', [120, 26, 60], [60, 14, -20]],
    ['village', [150, 8, 280], [150, 4, 240]],
  ];

  // Development-only handle for teleport, time control, and inspection.
  // It is removed from production builds.
  window.__game = {
    engine, world, player, camera, spells, enemies, npcs, weather, quests, journal, bestiary, collectibles, audio, hud,
    progression, charPanel, props, inventory, boss, cinematic, worldState,
    equipment, shop, profiler, dialogue, dialoguePanel, karma, caches, plants, mobile, warmth, cairns, catacombs,
    minimap, autosave, title, pause, settings, settingsPanel, bindings,
    step(n = 1, dt = 1 / 60) {
      for (let i = 0; i < n; i++) engine.tick(dt);
    },
    // Draw-call/triangle census from fixed camera poses. It renders without
    // advancing the simulation, so the numbers are reproducible between runs.
    probe(views = PROBE_VIEWS) {
      const r = engine.renderer;
      const cam = engine.camera;
      const pos = cam.position.clone();
      const quat = cam.quaternion.clone();
      const playerPos = player.position.clone();
      r.info.autoReset = false;
      const out = {};
      for (const [name, from, to] of views) {
        // Stand the player where the camera is and tick once, so every
        // distance-driven gate (LOD, interior dressing) settles for this view.
        player.position.set(from[0], from[1], from[2]);
        engine.tick(1 / 60);
        cam.position.set(from[0], from[1], from[2]);
        cam.lookAt(to[0], to[1], to[2]);
        cam.updateMatrixWorld(true);
        r.info.reset();
        engine.composer.render();
        out[name] = {
          calls: r.info.render.calls,
          ktris: Math.round(r.info.render.triangles / 1000),
        };
      }
      r.info.autoReset = true;
      player.position.copy(playerPos);
      cam.position.copy(pos);
      cam.quaternion.copy(quat);
      return out;
    },
  };

  const captureScene = new URLSearchParams(window.location.search).get('capture');
  if (captureScene) {
    import('./dev/CaptureDirector.js').then(({ startCaptureDirector }) => {
      startCaptureDirector(captureScene, {
        input: engine.input,
        engine,
        world,
        player,
        camera,
        spells,
        enemies,
        npcs,
        weather,
        quests,
        collectibles,
        audio,
        hud,
        progression,
        charPanel,
        props,
        inventory,
        boss,
        cinematic,
        worldState,
        equipment,
        shop,
        dialogue,
        dialoguePanel,
        karma,
        caches,
        plants,
        mobile,
        dialogueTree: MAELIS_TREE,
      });
    });
  }
}
