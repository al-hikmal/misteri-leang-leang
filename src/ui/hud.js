// Antarmuka: HUD, toast, narator suara, dan tombol layar
import { $ } from '../utils.js';
import { state } from '../game/state.js';
import { OBJECTIVES } from '../data/levels.js';
import { GEMS_TOTAL, ORBS_TOTAL } from '../config.js';

export function say(text) {
    if (!state.voice || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID'; u.rate = .95;
    speechSynthesis.speak(u);
}

let toastTimer;
export function toast(text) {
    const e = $('toast');
    e.textContent = text;
    e.style.opacity = 1;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { e.style.opacity = 0; }, 3200);
}

export function updateHud() {
    $('gems').textContent = '◆'.repeat(state.gems) + '◇'.repeat(GEMS_TOTAL - state.gems);
    $('obj').textContent = state.stage === 3
        ? (state.orbs < ORBS_TOTAL ? `Kumpulkan 3 bola cahaya (fragmen lukisan): ${state.orbs}/${ORBS_TOTAL}` : 'Fragmen lengkap. Temui titik emas.')
        : OBJECTIVES[Math.min(state.stage, 4)];
}

export const setZone = name => { $('zone').textContent = name; };
export const showAction = visible => { $('act').hidden = !visible; };
export const showEnd = () => { $('end').hidden = false; };

export function initUi({ onStart, onInteract }) {
    $('go').onclick = () => { $('start').hidden = true; onStart(); };
    $('act').onclick = onInteract;
    $('restart').onclick = () => location.reload();
    $('snd').onclick = () => {
        state.voice = !state.voice;
        $('snd').textContent = 'Narator suara: ' + (state.voice ? 'hidup' : 'mati');
        if (!state.voice && window.speechSynthesis) speechSynthesis.cancel();
    };
}
