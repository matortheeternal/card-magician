const FIELDS = ['hash', 'title', 'artist', 'platform', 'sourceUrl'];

export default class ImageSource {
    constructor(data = {}) {
        for (const field of FIELDS) this[field] = data[field] ?? '';
    }

    static load(data) {
        return data ? new this(data) : null;
    }

    save() {
        const data = {};
        for (const field of FIELDS)
            if (this[field]) data[field] = this[field];
        return data;
    }
}
