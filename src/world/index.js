// Menyusun seluruh dunia game
import { buildTerrain } from './terrain.js';
import { buildKarst } from './karst.js';
import { buildGate } from './gate.js';
import { buildCave } from './cave.js';
import { buildInteractables } from './interactables.js';

export function buildWorld(scene) {
    buildTerrain(scene);
    buildKarst(scene);
    buildGate(scene);
    const { torches } = buildCave(scene);
    const { markers, barriers, orbs } = buildInteractables(scene);
    return { torches, markers, barriers, orbs };
}
