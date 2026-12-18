import makeWatermarkOptions from './src/watermarkOptions.js';
import { resolveOption } from '../FaceSymbol/src/helpers.js';
import Watermark from './src/Watermark.js';
import { watermarkStyleOption } from './src/watermarkStyle.js';

const L = localize('module-M15-watermark');

export default class WatermarkModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'watermark',
            type: 'nested-menu',
            label: L`Watermark`,
            options: makeWatermarkOptions(),
            default: null
        }];
    }

    static createOptions() {
        return [watermarkStyleOption()];
    }

    loadImage(opt) {
        opt.imageUrl = this.resolveAsset(opt.imagePath);
    }

    loadWatermarkImages(options) {
        options.concat(options.flatMap(opt => opt.items || []))
            .filter(opt => Boolean(opt.imagePath))
            .map(opt => this.loadImage(opt));
    }

    async init() {
        this.watermarkField = this.fields[0];
        const colors = await this.loadFile('assets/spotlightColors.json');
        this.spotlightColors = JSON.parse(colors);
        this.loadWatermarkImages(this.watermarkField.options);
    }

    refreshOptions() {
        this.watermarkField.options = makeWatermarkOptions();
        this.loadWatermarkImages(this.watermarkField.options);
        changed(this.watermarkField);
    }

    async generateWatermarkImage(card) {
        if (!card.resolvedWatermark?.imageUrl) return null;
        const watermark = new Watermark(card, this);
        return await watermark.render();
    }

    resolveWatermark(card) {
        return resolveOption(this.watermarkField.options, card.resolved.watermark);
    }

    async updateWatermark(card) {
        card.resolvedWatermark = this.resolveWatermark(card);
        this.watermarkImageUrl = await this.generateWatermarkImage(card);
        this.requestRender();
    }

    bind(card, watch) {
        const fields = [
            'watermark', 'watermarkStyle', 'colorIdentity', 'superType',
            'hybridStyle', 'frame', 'faceSymbol'
        ];
        watch(card, fields, () => this.updateWatermark(card));
        watch(activeGame.watermarks, 'options', () => this.watermarksChanged(card));
    }

    async watermarksChanged(card) {
        this.refreshOptions();
        await this.updateWatermark(card);
    }

    render(card) {
        if (!this.watermarkImageUrl) return;
        const className = card.resolvedWatermark?.colored ? '' : ' class="tinted"';
        return `<img src="${this.watermarkImageUrl}"${className} />`;
    }
}
