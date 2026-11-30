import ArtModule from '../Art/main.js';

export default class SplitArtModule extends ArtModule {
    defaultImage(name) {
        return new URL(`../Art/assets/${name}.jpg`, import.meta.url).pathname;
    }

    async updateTopDefaultImage(card) {
        card.defaultTopImageUrl = await this.getDefaultImage(card.top);
        this.requestRender({ render: 'renderTop' });
    }

    async updateBottomDefaultImage(card) {
        card.defaultBottomImageUrl = await this.getDefaultImage(card.bottom);
        this.requestRender({ render: 'renderBottom' });
        this.requestRender({ render: 'renderRoom' });
    }

    bind(card, watch) {
        watch(card.top, ['colorIdentity', 'superType'],
              () => this.updateTopDefaultImage(card));
        watch(card.bottom, ['colorIdentity', 'superType'],
              () => this.updateBottomDefaultImage(card));
        watch(card, ['artImage'], () => {
            this.requestRender({ render: 'renderTop' });
            this.requestRender({ render: 'renderBottom' });
            this.requestRender({ render: 'renderRoom' });
        });
        watch(card, 'activeFrame', () => this.requestRender({ render: 'renderRoom' }));
    }

    fitRoomCrop(crop, dimensions) {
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

    renderRoom(card) {
        if (!card.activeFrame || !card.isRoom()) return '';
        const { imageUrl, crop } = card.artImage;
        const roomCrop = this.fitRoomCrop(crop, card.activeFrame.artDimensions);
        return super.render({
            artImage: { imageUrl, crop: roomCrop },
            defaultImageUrl: card.defaultBottomImageUrl
        });
    }

    renderTop(card) {
        if (!card.defaultTopImageUrl && !card.artImage.imageUrl) return '';
        return card.artImage.imageUrl ? (
            `<crop-image crop-width="${card.artImage.crop.width / 2 - 1}"
                         crop-height="${card.artImage.crop.height}"
                         offset-x="${card.artImage.crop.width / 2 + 1}"
                         offset-y="${card.artImage.crop.yOffset}"
                         src="${card.artImage.imageUrl}">
            </crop-image>`
        ) : `<img src="${card.defaultTopImageUrl}" />`;
    }

    renderBottom(card) {
        if (!card.defaultBottomImageUrl && !card.artImage.imageUrl) return '';
        return card.artImage.imageUrl ? (
            `<crop-image crop-width="${card.artImage.crop.width / 2 - 1}"
                         crop-height="${card.artImage.crop.height}"
                         offset-x="${card.artImage.crop.xOffset}"
                         offset-y="${card.artImage.crop.yOffset}"
                         src="${card.artImage.imageUrl}">
            </crop-image>`
        ) : `<img src="${card.defaultBottomImageUrl}" />`;
    }
}
