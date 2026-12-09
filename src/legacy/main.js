// Titik masuk game: merangkai semua modul dan menjalankan game loop
import * as THREE from 'three';
import { createEngine } from './core/engine.js';
import { createInput } from './core/input.js';
import { buildWorld } from './world/index.js';
import { animateInteractables } from './world/interactables.js';
import { createPlayer } from './game/player.js';
import { updateEnvironment } from './game/environment.js';
import { tryInteract } from './game/dialog.js';
import { state } from './game/state.js';
import { STATIONS } from './data/levels.js';
import { PLAYER } from './config.js';
import { initUi, updateHud, toast, say, setZone, showAction } from './ui/hud.js';

const engine = createEngine();
const world = buildWorld(engine.scene);
const player = createPlayer(engine.camera);

const input = createInput({
    canvas: engine.renderer.domElement,
    canLook: () => state.playing && !state.dialogOpen,
    onLook: (dx, dy) => player.look(dx, dy),
    onInteract: () => tryInteract(player)
});

initUi({
    onStart: () => {
        state.playing = true;
        updateHud();
        toast('Ikuti titik emas di depanmu');
        say('Kamu berdiri di depan gerbang Taman Prasejarah Leang-Leang. Ikuti titik emas.');
    },
    onInteract: () => tryInteract(player)
});
updateHud();

// Mengambil bola fragmen di Leang Pettakere saat pemain mendekat
function collectOrbs() {
    if (state.stage !== 3) return;
    world.orbs.forEach(o => {
        if (!o.userData.collected && player.distanceTo([o.position.x, o.position.z]) < PLAYER.orbRange) {
            o.userData.collected = true;
            state.orbs++;
            updateHud();
            toast(`Fragmen ${state.orbs}/3`);
        }
    });
}

const clock = new THREE.Clock();
let time = 0, zoneName = '';

function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05);
    time += dt;

    if (state.playing && !state.dialogOpen) {
        player.update(dt, input.axes(), state.stage, time);

        const zone = player.zone();
        if (zone !== zoneName) { zoneName = zone; setZone(zone); toast(zone); }

        collectOrbs();
        showAction(state.stage < 5 && player.isNear(STATIONS[state.stage].p));
    }

    player.applyToCamera();
    updateEnvironment(engine, player.position.z, world.torches, time);
    animateInteractables(world, state, time);
    engine.renderer.render(engine.scene, engine.camera);
}
frame();
