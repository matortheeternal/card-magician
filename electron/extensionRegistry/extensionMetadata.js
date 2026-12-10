import semver from 'semver';

const ID_PATTERN = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const MAJOR_MINOR_PATTERN = /^\d+\.\d+$/;

export const maxPackage = 300 * 1024 * 1024;
export const kinds = {
    game: ['games', 'game.json'], cardpart: ['cardparts', 'module.json'],
    template: ['templates', 'template.json'], exporter: ['exporters', 'exporter.json'],
    cardskin: ['cardskins', 'cardskin.json']
};
export const manifests = new Set(Object.values(kinds).map(([, name]) => name));

export function validId(id) {
    return typeof id === 'string' && id.length <= 180
        && ID_PATTERN.test(id);
}

export function versionOf(version) {
    return semver.valid(MAJOR_MINOR_PATTERN.test(version) ? `${version}.0` : version);
}
