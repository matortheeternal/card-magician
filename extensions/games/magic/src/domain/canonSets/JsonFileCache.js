export default class JsonFileCache {
    constructor({ segments, version, freshness }) {
        this.segments = segments;
        this.version = version;
        this.freshness = freshness;
    }

    get platform() { return activeGame.platform; }

    directory() {
        return this.platform.getJoinedPath(appEnvironment.paths.data, ...this.segments);
    }

    async path(name) {
        return this.platform.getJoinedPath(await this.directory(), `${name}.json`);
    }

    async read(name) {
        try {
            const entry = JSON.parse(await this.platform.readFile(await this.path(name)));
            return entry.version === this.version ? entry : null;
        } catch {
            return null;
        }
    }

    async write(name, data) {
        await this.platform.createDirectory(await this.directory());
        const entry = { version: this.version, savedAt: Date.now(), data };
        await this.platform.writeFile(await this.path(name), JSON.stringify(entry));
    }

    isFresh(entry) {
        return Date.now() - entry.savedAt < this.freshness;
    }

    async get(name, download) {
        const entry = await this.read(name);
        if (entry && this.isFresh(entry)) return entry.data;
        try {
            const data = await download();
            await this.write(name, data).catch(error => {
                log('canon-sets').warn(`Could not cache ${name}`, error);
            });
            return data;
        } catch (error) {
            if (!entry) throw error;
            log('canon-sets').warn(`Using cached ${name} after download failed`, error);
            return entry.data;
        }
    }
}
