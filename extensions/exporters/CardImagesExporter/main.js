import CardImageArtifact from './src/CardImageArtifact.js';
import { cardBackCanvas } from './src/cardBackCanvas.js';
import {
    printBleed, resolutionOptions, scaledBleed, scaledCardSize
} from './src/resolution.js';
import {
    bleedStrategyOptions,
    createBleedStrategy
} from './src/bleed/bleedStrategies.js';

const L = localize('card-images-exporter');
const CARD_BACK_NAME = 'CardBack';
const SCALES = ['1', '2', '3', '4'];

export default class CardImagesExporter extends CardMagicianExporter {
    saveOutputs = true;

    static get options() {
        return [{
            id: 'imageType',
            label: L`Image Type`,
            type: 'select',
            options: [
                { id: 'jpg', name: L`JPG` },
                { id: 'png', name: L`PNG` },
                { id: 'webp', name: L`WEBP` },
            ]
        }, {
            id: 'quality',
            label: L`Image Quality`,
            default: '0.92',
            hint: L([
                'A number between 0 and 1 indicating the image quality to be used\n'
                + '                    when creating images using file formats that '
                + 'support lossy compression.'
            ])
        }, {
            id: 'scale',
            label: L`Resolution`,
            type: 'preset',
            default: '2',
            options: resolutionOptions(SCALES),
            min: '0.1',
            customLabel: L`Scale`,
            hint: L`The size card images are exported at. Choose Custom to enter a
                    scale instead: 2 doubles the card's base size. Whole numbers give
                    the sharpest results.`
        }, {
            id: 'bleed',
            label: L`Bleed`,
            default: '0',
            hint: L`Extra image added to each side of the card, in pixels at 1× scale, so
                    it grows with the resolution. ${printBleed()} adds about 3 mm, the
                    bleed print services usually ask for.`
        }, {
            id: 'bleedStyle',
            label: L`Bleed Style`,
            type: 'select',
            options: bleedStrategyOptions(),
            hint: L`How the bleed around exported images is filled.`
        }];
    }

    get scale() {
        return parseFloat(this.config.scale) || 1;
    }

    get bleedPixels() {
        return scaledBleed(this.config.bleed, this.scale);
    }

    get cardSize() {
        return scaledCardSize(this.scale);
    }

    get savesCardBack() {
        return this.savesSharedOutputs && Boolean(activeProject.backImageUrl);
    }

    get bleedStrategy() {
        return this._bleedStrategy ??= createBleedStrategy(this.config.bleedStyle);
    }

    get extension() {
        return this.config.imageType;
    }

    get cardBackPath() {
        return `${CARD_BACK_NAME}.${this.extension}`;
    }

    getFilePath(baseCard, card) {
        const hasBackFace = Object.hasOwn(baseCard, 'back');
        const suffix = hasBackFace ? ` - ${card.faceKey}` : '';
        return `${baseCard.baseName}${suffix}.${this.extension}`;
    }

    /**
     * @param {CardSheetArtifact} cardSheetArtifact
     * @yields {Promise<OutputItem>}
     */
    async *transform(cardSheetArtifact) {
        const outputs = cardSheetArtifact.cardOutputs(this.cardSize);
        for await (const output of outputs) yield this.cardImageOutput(output);
        yield* this.cardBackOutputs();
    }

    cardImageOutput({ card, cardCanvas }) {
        const baseCard = card.card.baseCard;
        const artifact = new CardImageArtifact(
            baseCard,
            card.faceKey,
            this.bleedStrategy.apply(cardCanvas, this.bleedPixels),
            this.config
        );
        return { filePath: this.getFilePath(baseCard, card), artifact };
    }

    async *cardBackOutputs() {
        if (!this.savesCardBack || this.cardBackStarted) return;
        this.cardBackStarted = true;
        const canvas = await this.renderCardBack();
        if (!canvas) return;
        const artifact = new CardImageArtifact(null, 'back', canvas, this.config);
        yield { filePath: this.cardBackPath, artifact };
    }

    async renderCardBack() {
        const url = activeProject.backImageUrl;
        try {
            const trim = await cardBackCanvas(url, this.cardSize);
            return this.bleedStrategy.apply(trim, this.bleedPixels);
        } catch (error) {
            log('export').warn('Skipped exporting the card back:', error);
            return null;
        }
    }

    get faceCount() {
        return window.activeProject.cards.reduce((total, card) => {
            return total + 1 + (Object.hasOwn(card, 'back') ? 1 : 0);
        }, 0);
    }

    getOutputCount() {
        return this.faceCount + (this.savesCardBack ? 1 : 0);
    }
}
