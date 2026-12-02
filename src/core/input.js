// Input keyboard, mouse, dan layar sentuh
import { clamp } from '../utils.js';

export function createInput({ canvas, canLook, onLook, onInteract }) {
    const keys = {}, joy = { x: 0, y: 0 }, pointers = {};

    addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyE') onInteract(); });
    addEventListener('keyup', e => { keys[e.code] = false; });

    canvas.addEventListener('pointerdown', e => {
        pointers[e.pointerId] = {
            x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
            move: e.pointerType === 'touch' && e.clientX < innerWidth * .4 // sisi kiri layar sentuh = joystick
        };
    });

    addEventListener('pointermove', e => {
        const p = pointers[e.pointerId];
        if (!p || !canLook()) return;
        if (p.move) {
            joy.x = clamp((e.clientX - p.sx) / 50, -1, 1);
            joy.y = clamp((e.clientY - p.sy) / 50, -1, 1);
        } else {
            onLook(e.clientX - p.x, e.clientY - p.y);
            p.x = e.clientX; p.y = e.clientY;
        }
    });

    const release = e => {
        const p = pointers[e.pointerId];
        if (p && p.move) joy.x = joy.y = 0;
        delete pointers[e.pointerId];
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    return {
        // forward: maju(+)/mundur(-), strafe: kanan(+)/kiri(-)
        axes() {
            return {
                forward: (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y,
                strafe: (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x
            };
        }
    };
}
