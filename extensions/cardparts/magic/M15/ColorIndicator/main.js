import coloredAsset from '../Color/src/coloredAsset.js';
import imageUrl from '../Color/src/imageUrl.js';
import { orderIndicatorColors } from './src/indicatorOrder.js';

export default class ColorIndicatorModule extends CardMagicianModule {
    indicatorImage(colorKey) {
        const pathFor = key => this.resolveAsset(`indicator/${key}.png`);
        return coloredAsset(this, colorKey, pathFor);
    }

    blendIndicatorSlices(colors) {
        const ordered = orderIndicatorColors(colors);
        const images = ordered.map(color => this.indicatorImage(color.char));
        const count = images.length;
        let result = images[0];
        for (let i = 1; i < count; i++) {
            const mask = this.resolveAsset(`masks/${count}_${i}.webp`);
            result = this.maskedBlend(result, images[i], mask);
        }
        return result.publish();
    }

    async getIndicatorImage(card) {
        const colors = card.colorIdentity.indicatorColors;
        if (colors.length === 1)
            return imageUrl(this.indicatorImage(card.getCardColorKey()));
        if (colors.length === 2) {
            const [c1, c2] = colors;
            const img1 = this.indicatorImage(c1.char);
            const img2 = this.indicatorImage(c2.char);
            return this.linearBlend(img1, img2, 0.5, 0.5, 0.499, 0.499).publish();
        }
        if (colors.length >= 3 && colors.length <= 5)
            return this.blendIndicatorSlices(colors);
        if (colors.length > 5)
            return imageUrl(this.indicatorImage('m'));
        return '';
    }

    async updateIndicator(card) {
        this.colorIdentityImage = await this.getIndicatorImage(card);
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, 'colorIdentity', () => this.updateIndicator(card));
    }

    render(card) {
        return this.colorIdentityImage && (
            `<img src="${this.colorIdentityImage}">`
        );
    }
}
