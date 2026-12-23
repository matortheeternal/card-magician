import coloredAsset from '../Color/src/coloredAsset.js';
import { canRenderPopout, popoutHtml } from './src/popoutHtml.js';

const L = localize('module-M15-art');

export default class ArtModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'artImage',
            type: 'image',
            role: 'art',
            label: L`Art Image`
        }];
    }

    async init(card) {
        this.artImageField = this.fields[0];

        card.setAspectRatio = ({ width, height }) => {
            this.artImageField.aspectRatio = width / height;
        };
    }

    defaultImage(name) {
        return this.resolveAsset(name + '.jpg');
    }

    colorImage(colorKey) {
        return coloredAsset(this, colorKey, key => this.defaultImage(key));
    }

    getDefaultColorImage(card, colorCount) {
        if (card.colorIdentity?.hasAnyColorSource?.())
            return this.defaultImage('m');
        const colors = card.colorIdentity?.colors || [];
        if (colorCount === 0)
            return this.defaultImage(card.isLand?.() ? 'l' : 'c');
        if (colorCount === 1)
            return this.colorImage(card.getCardColorKey());
        if (colorCount === 2) {
            const imgUrl1 = this.colorImage(colors[0].char);
            const imgUrl2 = this.colorImage(colors[1].char);
            return this.combineBlend(imgUrl1, imgUrl2);
        }
        return this.defaultImage('m');
    }

    getDefaultTypeImage(card) {
        if (card.isLand?.())
            return this.defaultImage('l');
        if (card.colorIdentity?.isMulticolor())
            return this.defaultImage('m');
        if (card.isArtifact?.())
            return this.defaultImage('a');
        return null;
    }

    async getDefaultImage(card) {
        const colorCount = card.colorIdentity?.colors?.length;
        const colorImage = this.getDefaultColorImage(card, colorCount);
        const typeImage = this.getDefaultTypeImage(card);
        if (typeImage) {
            const blendImage = this.combineBlend(colorImage, typeImage);
            return blendImage.publish();
        }
        return colorImage.publish
            ? await colorImage.publish()
            : colorImage;
    }

    async updateDefaultImage(card) {
        const request = this.defaultImageRequest = this.getDefaultImage(card);
        const defaultImageUrl = await request;
        if (request !== this.defaultImageRequest) return;
        card.defaultImageUrl = defaultImageUrl;
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['colorIdentity', 'superType'], () => this.updateDefaultImage(card));
        watch(card, ['artImage'], () => this.requestRender({ render: '*' }));
    }

    artCrop(card) {
        return card.artImage.crop;
    }

    placeholderImageUrl(card) {
        return card.defaultImageUrl;
    }

    render(card) {
        const placeholderUrl = this.placeholderImageUrl(card);
        if (!placeholderUrl && !card.artImage.imageUrl) return '';
        const crop = this.artCrop(card);
        return card.artImage.imageUrl ? (
            `<crop-image crop-width="${crop.width}"
                         crop-height="${crop.height}"
                         offset-x="${crop.xOffset}"
                         offset-y="${crop.yOffset}"
                         src="${card.artImage.imageUrl}">
            </crop-image>`
        ) : `<img src="${placeholderUrl}" />`;
    }

    renderPopout(card) {
        const crop = this.artCrop(card);
        if (!canRenderPopout(card.artImage, crop)) return '';
        return popoutHtml(card.artImage, crop);
    }
}
