import ArtSource from './ArtSource.js';
import RemoteArt from './RemoteArt.js';
import RemoteArtist from './RemoteArtist.js';
import { groupTraits } from './artTraits.js';
import { httpUrl } from './httpUrl.js';

const PLATFORM_NAMES = {
    artstation: 'ArtStation',
    instagram: 'Instagram'
};

const ITEM_READERS = {
    artworks: (source, { results = [] }) => {
        return results.map(result => source.toRemoteArt(result));
    },
    artists: (source, { artists = [] }) => {
        return artists.map(group => source.toRemoteArtist(group));
    }
};

function readCanon(canon) {
    if (!canon) return null;
    return {
        cardName: String(canon.card?.title ?? ''),
        setName: String(canon.card?.setName ?? '')
    };
}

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
            imageUrl: httpUrl(result.imageUrl, this.endpoint),
            canon: readCanon(result.canon)
        });
    }

    toRemoteArtist({ artist, matches, samples = [] }) {
        const arts = samples.map(sample => this.toRemoteArt(sample));
        return new RemoteArtist({
            name: String(artist ?? ''), url: arts[0]?.artistUrl,
            matches: Number(matches) || 0, samples: arts
        });
    }

    toLayer({ query, terms = [] }) {
        return {
            query: String(query),
            terms: terms.map(term => ({
                kind: String(term.kind),
                query: String(term.query ?? ''),
                label: String(term.label ?? ''),
                count: Number(term.count) || 0,
                isNegated: Boolean(term.negate),
                images: (term.images ?? [])
                    .map(url => httpUrl(url, this.endpoint))
                    .filter(Boolean)
            }))
        };
    }

    async search({ mode = 'artworks', ...criteria }) {
        const response = await this.request('/api/search', {
            method: 'POST', body: { mode, ...criteria }
        });
        return {
            items: ITEM_READERS[mode](this, response),
            layers: (response.layers ?? []).map(layer => this.toLayer(layer)),
            total: response.total ?? 0,
            hidden: response.hidden ?? {},
            tookMs: response.tookMs ?? 0
        };
    }

    async suggest(text) {
        const query = new URLSearchParams({ q: text });
        const suggestions = await this.request(`/api/suggest?${query}`);
        return suggestions.map(({ kind, label, detail, insert }) => ({
            kind: String(kind), label: String(label), detail: String(detail ?? ''),
            insert: String(insert)
        }));
    }

    async describe(art) {
        const path = `/api/artworks/${encodeURIComponent(art.id)}`;
        const { predictions = [] } = await this.request(path);
        return groupTraits(predictions);
    }

    async uploadImage(file) {
        const { id } = await this.request('/api/uploads', {
            method: 'POST', body: await file.arrayBuffer(), contentType: file.type
        });
        return String(id);
    }

    async uploadImageUrl(url) {
        const { id } = await this.request('/api/uploads/url', {
            method: 'POST', body: { url }
        });
        return String(id);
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
