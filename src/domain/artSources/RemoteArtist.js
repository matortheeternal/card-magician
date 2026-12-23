export default class RemoteArtist {
    constructor({ name, url = '', matches = 0, samples = [] }) {
        Object.assign(this, { name, url, matches, samples });
    }
}
