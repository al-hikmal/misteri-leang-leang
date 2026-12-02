// Transisi suasana luar ruangan ke dalam gua, dan kedipan obor
import { clamp, lerp } from '../utils.js';

export function updateEnvironment(engine, z, torches, t) {
    const { scene, lights, skyColor, caveColor } = engine;
    const k = clamp((-z - 52) / 8, 0, 1); // 0 = di luar, 1 = di dalam gua

    scene.background.lerpColors(skyColor, caveColor, k);
    scene.fog.color.copy(scene.background);
    scene.fog.near = lerp(25, 3, k);
    scene.fog.far = lerp(130, 48, k);

    lights.hemi.intensity = lerp(.9, .15, k);
    lights.sun.intensity = lerp(.9, 0, k);
    lights.flashlight.intensity = lerp(.3, 1.8, k);

    torches.forEach((l, i) => { l.intensity = (i < 3 ? 1.2 : 1.5) + .2 * Math.sin(t * (i < 3 ? 13 : 3) + i); });
}
