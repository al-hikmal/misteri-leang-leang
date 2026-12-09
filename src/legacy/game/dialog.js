// Dialog stasiun: narasi, kuis, dan hasil jawaban
import { $ } from '../utils.js';
import { state } from './state.js';
import { STATIONS } from '../data/levels.js';
import { ORBS_TOTAL } from '../config.js';
import { say, toast, updateHud, showAction, showEnd } from '../ui/hud.js';

export function tryInteract(player) {
    if (!state.playing || state.dialogOpen || state.stage > 4) return;
    const s = STATIONS[state.stage];
    if (!player.isNear(s.p)) return;
    if (state.stage === 3 && state.orbs < ORBS_TOTAL) {
        toast(`Kumpulkan 3 fragmen dulu (${state.orbs}/${ORBS_TOTAL})`);
        return;
    }
    openStation(s);
}

function openStation(s) {
    state.dialogOpen = true;
    $('dlg').hidden = false;
    showAction(false);
    $('dt').textContent = s.t;
    $('dtx').textContent = s.n;
    $('opts').innerHTML = '';
    $('fb').textContent = '';
    $('nxt').hidden = false;
    $('nxt').textContent = 'Lanjut ke pertanyaan';
    $('nxt').onclick = () => showQuestion(s);
    say(s.n);
}

function showQuestion(s) {
    $('nxt').hidden = true;
    $('dtx').textContent = s.q;
    const box = $('opts');
    box.innerHTML = '';
    s.o.forEach((text, k) => {
        const b = document.createElement('button');
        b.textContent = text;
        b.onclick = () => {
            if (k === s.a) showResult(s);
            else { b.classList.add('bad'); b.disabled = true; $('fb').textContent = 'Belum tepat. Coba pilihan lain.'; }
        };
        box.appendChild(b);
    });
    say(s.q);
}

function showResult(s) {
    $('opts').innerHTML = '';
    $('fb').textContent = '';
    $('dtx').textContent = 'Benar! ' + s.f;
    say('Benar! ' + s.f);
    const next = $('nxt');
    next.hidden = false;
    next.textContent = state.stage === 4 ? 'Baca pesan leluhur' : 'Lanjutkan';
    next.onclick = () => {
        $('dlg').hidden = true;
        state.dialogOpen = false;
        if (state.stage > 0) state.gems = state.stage;
        state.stage++;
        updateHud();
        if (state.stage > 4) {
            state.playing = false;
            showEnd();
            say('Keempat kepingan menyatu. Misteri Leang-Leang terpecahkan.');
        } else {
            toast(state.stage > 1 ? 'Kepingan didapat!' : 'Segel terbuka!');
        }
    };
}
