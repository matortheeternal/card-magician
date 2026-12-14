import M15AlteredImporter from './M15AlteredImporter.js';

const IMAGE_STYLES = ['fullart', 'borderless', 'boxed', 'spillover'];

export default class M15BattleImporter extends M15AlteredImporter {
    static expectedStylesheet = 'm15-mainframe-battles';
    static expectedVersion = '2026-09-06';

    get template() {
        return 'magic/M15/Battle';
    }

    get artSize() {
        const imageStyle = this.stylingData?.image_style;
        if (IMAGE_STYLES.includes(imageStyle)) return imageStyle;
        return 'auto';
    }

    async importProps(fields, cmCardFace) {
        await super.importProps(fields, cmCardFace);
        if (!fields?.loyalty || this.stylingData?.defense_style === 'pt') return;
        cmCardFace.defense = fields.loyalty;
        delete cmCardFace.loyalty;
    }

    async importOptions(cmCardFace) {
        await super.importOptions(cmCardFace);
        delete cmCardFace.frame;
        if (this.mseFrames.includes('nyx')) cmCardFace.nyxStyle = 'standard';
        if (this.mseFrames.includes('snow')) cmCardFace.snowStyle = 'standard';
        if (this.mseFrames.includes('vehicle')) cmCardFace.vehicleStyle = 'standard';
        if (this.mseFrames.includes('universes beyond')) cmCardFace.ubStyle = 'standard';
    }
}
