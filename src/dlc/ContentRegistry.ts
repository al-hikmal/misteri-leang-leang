export interface ContentPackManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  type: 'dlc' | 'mod';
  category: 'environment' | 'texture' | 'audio' | 'puzzle' | 'level' | 'endgame';
  description: string;
  entries?: Array<{
    id: string;
    title: string;
    summary: string;
    classification: 'Fakta Arkeologi Terverifikasi' | 'Catatan Ekspedisi (Fiksi)';
  }>;
}

export const BUILTIN_CONTENT_PACKS: ContentPackManifest[] = [
  {
    id: 'core-maros-expedition',
    name: 'Ekspedisi Maros-Pangkep Inti',
    version: '1.0.0',
    author: 'Tim Arkeologi Nusantara',
    type: 'dlc',
    category: 'level',
    description: 'Paket kampanye utama Taman Prasejarah Leang-Leang (Level 0–2 aktif pada rilis Fase 1).',
  },
  {
    id: 'endgame-digital-museum',
    name: 'Arsip Museum Digital (Endgame Blueprint)',
    version: '1.0.0',
    author: 'Tim Arkeologi Nusantara',
    type: 'dlc',
    category: 'endgame',
    description: 'Struktur registri konten data-driven siap ekspansi untuk Digital Museum & Archaeologist Challenge.',
  },
];

export class ContentRegistry {
  private packs = new Map<string, ContentPackManifest>();

  constructor() {
    for (const pack of BUILTIN_CONTENT_PACKS) {
      this.packs.set(pack.id, pack);
    }
  }

  registerPack(pack: ContentPackManifest): boolean {
    if (!pack.id || !pack.name || !pack.type) return false;
    this.packs.set(pack.id, pack);
    return true;
  }

  getAllPacks(): ContentPackManifest[] {
    return Array.from(this.packs.values());
  }

  getPack(id: string): ContentPackManifest | undefined {
    return this.packs.get(id);
  }
}
