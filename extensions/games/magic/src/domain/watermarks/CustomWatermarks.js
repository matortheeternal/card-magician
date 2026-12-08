export const CUSTOM_WATERMARK_PREFIX = 'custom/';

export default class CustomWatermarks {
    constructor(customWatermarkManager) {
        this.customWatermarkManager = customWatermarkManager;
    }

    get illustrated() {
        return this.customWatermarkManager.collection
            .filter(watermark => watermark.image?.imageUrl);
    }

    optionId(watermark) {
        return `${CUSTOM_WATERMARK_PREFIX}${watermark.id}`;
    }

    option(watermark) {
        return {
            id: this.optionId(watermark),
            name: watermark.name,
            imageUrl: watermark.image.imageUrl,
            colored: Boolean(watermark.keepColors)
        };
    }

    get options() {
        return this.illustrated.map(watermark => this.option(watermark));
    }

    changed() {
        changed(this, 'options');
    }
}
