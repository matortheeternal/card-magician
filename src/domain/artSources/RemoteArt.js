export default class RemoteArt {
    constructor({ sourceId, id, title = '', artist = '', artistUrl = '', url = '',
        platform = '', imageUrl = '', canon = null }) {
        Object.assign(this, { sourceId, id, title, artist, artistUrl, url, platform,
            imageUrl, canon });
    }

    get key() {
        return `${this.sourceId}:${this.id}`;
    }

    get displayName() {
        return [this.title, this.artist].filter(Boolean).join(' · ');
    }

    get caption() {
        return this.artist || this.title;
    }

    get subcaption() {
        return this.artist ? this.title : '';
    }

    get description() {
        return [this.title, this.artist, this.platform].filter(Boolean).join(' · ');
    }
}
