import type { ContentPackManifest } from './ContentRegistry';

export interface ModValidationResult {
  valid: boolean;
  manifest?: ContentPackManifest;
  error?: string;
}

const ALLOWED_CATEGORIES = new Set(['environment', 'texture', 'audio', 'puzzle', 'level', 'endgame']);

/**
 * Validates JSON-only mod manifests. Explicitly rejects any embedded script
 * or executable fields so user mods can never run arbitrary JavaScript.
 */
export function validateModManifestJson(rawJson: string): ModValidationResult {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Manifest mod harus berupa objek JSON.' };
    }
    if ('script' in parsed || 'code' in parsed || 'eval' in parsed || 'onLoadJs' in parsed) {
      return { valid: false, error: 'Eksekusi JavaScript kustom dilarang demi keamanan.' };
    }
    if (typeof parsed.id !== 'string' || typeof parsed.name !== 'string') {
      return { valid: false, error: 'Field "id" dan "name" wajib berupa string.' };
    }
    const category = String(parsed.category ?? '');
    if (!ALLOWED_CATEGORIES.has(category)) {
      return { valid: false, error: 'Kategori mod tidak valid.' };
    }
    const manifest: ContentPackManifest = {
      id: parsed.id,
      name: parsed.name,
      version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
      author: typeof parsed.author === 'string' ? parsed.author : 'Komunitas',
      type: parsed.type === 'dlc' ? 'dlc' : 'mod',
      category: category as ContentPackManifest['category'],
      description: typeof parsed.description === 'string' ? parsed.description : '',
    };
    return { valid: true, manifest };
  } catch {
    return { valid: false, error: 'Format JSON tidak valid.' };
  }
}
