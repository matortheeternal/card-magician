import coloredAsset from '../../../Color/src/coloredAsset.js';
import imageUrl from '../../../Color/src/imageUrl.js';
import activeTextStructure from '../activeTextStructure.js';

const PTMixin = {
    get ptSubfolder() {
        if (activeTextStructure(this.card) === 'station') return 'spacecraft';
        return this.card.isBackDFC?.() ? 'back' : 'standard';
    },

    get ptFolder() {
        return this.resolveAssetPath(`element/pt/${this.ptSubfolder}`);
    },

    getPtKey(card) {
        if (card.colorIdentity.isHybrid()) return 'c';
        return card.getCardColorKey();
    },

    getPtPath(card) {
        if (this.showVehicleTrim)
            return this.resolveAssetPath(`element/pt/vehicle.png`);
        const pathFor = key => `${this.ptFolder}/${key}.png`;
        return coloredAsset(this.ctx, this.getPtKey(card), pathFor);
    },

    async resolvePt(card) {
        const image = await imageUrl(this.getPtPath(card));
        const style = { '--pt-background': `url("${image}")` };
        return { id: 'pt', style };
    },
};

export default {
    group: 'vars',
    resolve: 'resolvePt',
    mixin: PTMixin
};
