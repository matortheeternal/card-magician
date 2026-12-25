import coloredAsset from '../../../../M15/Color/src/coloredAsset.js';
import imageUrl from '../../../../M15/Color/src/imageUrl.js';

const LEVELS = [1, 2, 3];
const DARKEST_LEVEL = 2;
const LEVEL_PARTS = { bg: 'band', arrow: 'arrow', pt: 'pt' };

const LevelsMixin = {
    getLevelKey(card) {
        return this.getPtKey(card);
    },

    levelPartFolder(part, level) {
        const shade = Math.min(level, DARKEST_LEVEL);
        return this.resolveAssetPath(`element/${part}/level_${shade}`);
    },

    async resolveLevelPart(card, part, level) {
        const folder = this.levelPartFolder(part, level);
        const pathFor = key => `${folder}/${key}.webp`;
        const key = this.getLevelKey(card);
        const url = await imageUrl(coloredAsset(this.ctx, key, pathFor));
        return `url("${url}")`;
    },

    async resolveLevels(card) {
        if (!card.hasLevels?.()) return;
        const parts = Object.entries(LEVEL_PARTS);
        const entries = LEVELS.flatMap(level => parts.map(async ([name, part]) => {
            const image = await this.resolveLevelPart(card, part, level);
            return [`--level-${level}-${name}`, image];
        }));
        return { id: 'levels', style: Object.fromEntries(await Promise.all(entries)) };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveLevels',
    mixin: LevelsMixin
};
