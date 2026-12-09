import type { GameStateData } from '../core/GameState';

export type NpcId = 'daeng_rannu' | 'dr_ratna' | 'ardi' | 'kalingga';

export interface DialogueOption {
  id: string;
  label: string;
  questId?: string;
  rewardBattery?: boolean;
  puzzleId?: string;
}

export interface NpcDialogue {
  npcId: NpcId;
  name: string;
  role: string;
  text: string;
  options: DialogueOption[];
}

const NPC_COPY: Record<NpcId, Pick<NpcDialogue, 'name' | 'role'>> = {
  daeng_rannu: { name: 'Daeng Baco', role: 'Penjaga Kawasan' },
  dr_ratna: { name: 'Daeng Baco', role: 'Penjaga Kawasan' },
  ardi: { name: 'Ardi', role: 'Pemandu Muda Desa' },
  kalingga: { name: 'Kalingga', role: 'Kolektor Artefak Ilegal' },
};

export function createNpcDialogue(npcId: NpcId, state: GameStateData): NpcDialogue {
  const common = NPC_COPY[npcId];
  const accepted = state.completedQuests.includes(`npc_quest_${npcId}`);
  const content: Record<NpcId, { text: string; options: DialogueOption[] }> = {
    daeng_rannu: {
      text: state.currentLevel === 3
        ? 'Selamat datang di Leang Pettae. Jaga jarak dari permukaan gua dan ikuti jalur yang ditandai. Jangan menyentuh lukisan atau dinding.'
        : state.currentLevel === 2
          ? 'Jalur menuju Leang Pettakere melewati sungai dan tangga tebing. Perhatikan pijakan, lalu amati panel dari area pengunjung.'
          : 'Selamat datang di kawasan Leang-Leang. Mulailah dengan membaca informasi di pusat pengunjung; kita akan membuka jalur berikutnya setelah orientasi selesai.',
      options: state.currentLevel === 1
        ? [{ id: 'site_rules', label: 'Saya memahami aturan situs.' }]
        : state.currentLevel === 2
          ? [{ id: 'site_rules', label: 'Saya akan mengikuti aturan situs.' }, { id: 'start_pettakere_quiz', label: 'Kirim laporan Pettakere', puzzleId: 'quiz_pettakere' }]
          : state.currentLevel === 3
            ? [{ id: 'site_rules', label: 'Saya akan mengikuti aturan situs.' }, { id: 'start_pettae_quiz', label: 'Kirim laporan akhir', puzzleId: 'quiz_pettae_final' }]
            : [{ id: 'site_rules', label: 'Saya akan mengikuti aturan situs.' }],
    },
    dr_ratna: {
      text: state.currentAct === 1
        ? 'Tari, Profesor Hadi meninggalkan tenda untuk menyelidiki Leang Pettae. Bawa catatan dan peta, ceritakan apa yang kamu temukan, lalu saya akan memberi izin masuk ke area penelitian.'
        : 'Catat apa yang terlihat dari jarak aman. Usia seni cadas berbeda antar situs; jangan memindahkan penanggalan dari satu gua ke gua lain.',
      options: state.currentAct === 1
        ? [{ id: 'accept_permit', label: 'Saya akan mengikuti aturan dan mencari Profesor Hadi.' }]
        : [{ id: 'research_notes', label: 'Saya akan mencatat temuan dengan hati-hati.' }],
    },
    ardi: {
      text: state.currentLevel === 2
        ? 'Di tepi sungai, cari jejak mineral merah pada batuan. Tetap di jalur dan jangan mengambil benda dari kawasan.'
        : 'Saya bisa membantu menunjukkan fasilitas dan jalur pengunjung. Kalau perlu, saya punya satu sel baterai cadangan untuk perjalanan.',
      options: accepted
        ? [{ id: 'thanks', label: 'Terima kasih atas bantuannya.' }]
        : [{ id: 'accept_help', label: 'Terima bantuan dan sel baterai', questId: 'npc_quest_ardi', rewardBattery: true }, { id: 'decline_help', label: 'Tidak, terima kasih.' }],
    },
    kalingga: {
      text: 'Profesor Hadi sudah menemukan jalan ke relik. Kalian hanya perlu diam, lalu saya akan membawa artefak itu keluar dari sini. Bukit ini tidak akan menghalangi saya.',
      options: [{ id: 'observe_kalingga', label: 'Amati rencana Kalingga dari persembunyian.' }, { id: 'taunt_kalingga', label: 'Alihkan perhatian dengan berseru.' }],
    },
  };
  return { npcId, ...common, ...content[npcId] };
}
