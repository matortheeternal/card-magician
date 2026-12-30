import ColorIndicatorModule from '../../M15/ColorIndicator/main.js';

export default class ClassicColorIndicatorModule extends ColorIndicatorModule {
    blendIndicatorHalves(colors) {
        return this.maskedBlend(
            this.resolveAsset('indicator/outline.png'),
            super.blendIndicatorHalves(colors),
            this.resolveAsset('masks/divider.webp')
        );
    }
}
