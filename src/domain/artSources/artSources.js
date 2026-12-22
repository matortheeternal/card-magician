import AetherIndexSource from './AetherIndexSource.js';
import { artSourcePreferences } from './artSourcePreferences.js';

export async function getArtSource() {
    await artSourcePreferences.ready();
    return new AetherIndexSource({ endpoint: artSourcePreferences.aetherIndexUrl });
}
