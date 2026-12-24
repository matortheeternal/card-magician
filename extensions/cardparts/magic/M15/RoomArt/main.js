import ArtModule from '../Art/main.js';

export default class RoomArtModule extends ArtModule {
    defaultImage(name) {
        return new URL(`../Art/assets/${name}.jpg`, import.meta.url).pathname;
    }

    bind(card, watch) {
        watch(card.bottom, ['colorIdentity', 'superType'],
              () => this.updateDefaultImage(card.bottom));
        watch(card, ['artImage', 'activeFrame'], () => this.requestRender());
    }

    fitCrop(crop, dimensions) {
        const scale = Math.min(crop.width / dimensions.width,
                               crop.height / dimensions.height);
        const width = dimensions.width * scale;
        const height = dimensions.height * scale;
        return {
            width,
            height,
            xOffset: crop.xOffset + (crop.width - width) / 2,
            yOffset: crop.yOffset + (crop.height - height) / 2
        };
    }

    render(card) {
        const { imageUrl, crop } = card.artImage;
        const fittedCrop = this.fitCrop(crop, card.activeFrame.artDimensions);
        return super.render({
            artImage: { imageUrl, crop: fittedCrop },
            defaultImageUrl: card.bottom.defaultImageUrl
        });
    }
}
