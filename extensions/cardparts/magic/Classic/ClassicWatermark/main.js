import WatermarkModule from '../../M15/Watermark/main.js';

export default class ClassicWatermarkModule extends WatermarkModule {
    imageClass(watermark) {
        const isManaSymbol = Boolean(watermark?.id.startsWith('mana/'));
        return isManaSymbol ? 'mana-symbol' : super.imageClass(watermark);
    }
}
