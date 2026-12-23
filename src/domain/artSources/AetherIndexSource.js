import ArtSource from './ArtSource.js';
import RemoteArt from './RemoteArt.js';
import { httpUrl } from './httpUrl.js';

const PLATFORM_NAMES = {
    artstation: 'ArtStation',
    instagram: 'Instagram'
};

export default class AetherIndexSource extends ArtSource {
    static id = 'aether-index';

    toRemoteArt(result) {
        return new RemoteArt({
            sourceId: AetherIndexSource.id,
            id: String(result.id),
            title: String(result.title ?? ''),
            artist: String(result.artist ?? ''),
            artistUrl: httpUrl(result.artistUrl),
            url: httpUrl(result.url),
            platform: PLATFORM_NAMES[result.platform] ?? String(result.platform ?? ''),
            imageUrl: httpUrl(result.imageUrl, this.endpoint)
        });
    }

    async search({ query, offset = 0, limit = 60, exclude }) {
        const body = { layers: [query], offset, limit };
        if (exclude) body.exclude = exclude;
        const response = await this.request('/api/search', { method: 'POST', body });
        return {
            results: (response.results ?? []).map(result => this.toRemoteArt(result)),
            total: response.total ?? 0,
            hidden: response.hidden ?? {}
        };
    }

    async match(hashes, maxDistance) {
        const response = await this.request('/api/match', {
            method: 'POST', body: { hashes, maxDistance }
        });
        return (response.matches ?? []).map(match => {
            return (match.results ?? []).map(result => ({
                art: this.toRemoteArt(result), distance: Number(result.distance)
            }));
        });
    }

    async status() {
        const { ranker } = await this.request('/api/status');
        return { ready: ranker?.status === 'ready', artworks: ranker?.artworks ?? 0 };
    }
}
