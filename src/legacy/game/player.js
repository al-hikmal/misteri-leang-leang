// Pemain: posisi, arah pandang, gerak, dan batas area
import { PLAYER, LIMITS, CAVE_ENTRANCE_Z, ZONES } from '../config.js';
import { clamp } from '../utils.js';

export function createPlayer(camera) {
    const pos = camera.position;
    pos.set(...PLAYER.start);
    const player = { yaw: 0, pitch: 0, position: pos };

    player.look = (dx, dy) => {
        player.yaw -= dx * .005;
        player.pitch = clamp(player.pitch - dy * .005, -1.2, 1.2);
    };

    player.update = (dt, { forward, strafe }, stage, time) => {
        let dx = -Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe;
        let dz = -Math.cos(player.yaw) * forward - Math.sin(player.yaw) * strafe;
        const len = Math.hypot(dx, dz);
        if (len > 1) { dx /= len; dz /= len; }

        const halfWidth = pos.z < CAVE_ENTRANCE_Z ? 6.3 : 13; // gua lebih sempit daripada area luar
        pos.x = clamp(pos.x + dx * PLAYER.speed * dt, -halfWidth, halfWidth);
        pos.z = clamp(pos.z + dz * PLAYER.speed * dt, LIMITS[Math.min(stage, 4)] + .6, 16);
        pos.y = PLAYER.start[1] + (len > .1 ? Math.sin(time * 9) * .04 : 0); // efek goyang saat berjalan
    };

    player.applyToCamera = () => camera.rotation.set(player.pitch, player.yaw, 0);
    player.distanceTo = ([x, z]) => Math.hypot(pos.x - x, pos.z - z);
    player.isNear = point => player.distanceTo(point) < PLAYER.interactRange;
    player.zone = () => ZONES.find(([zMin]) => pos.z > zMin)[1];

    return player;
}
