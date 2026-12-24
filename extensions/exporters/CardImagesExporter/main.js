import CardImageArtifact from './src/CardImageArtifact.js';
import {
    bleedStrategyOptions,
    createBleedStrategy
} from './src/bleed/bleedStrategies.js';

const L = localize('card-images-exporter');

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
            label: L`Scale`,
            default: '2',
            hint: L`A number corresponding to how much the base card size should be
                    scaled. A value of 2 corresponds to doubling the size.`
        }, {
            id: 'bleed',
            label: L`Bleed`,
            default: '0',
            hint: L`A number corresponding to the number of pixels of bleed outline to
                    add around exported images.`
        }, {
            id: 'bleedStyle',
            label: L`Bleed Style`,
            type: 'select',
            options: bleedStrategyOptions(),
            hint: L`How the bleed around exported images is filled.`
        }];
    }

    get bleedPixels() {
        return Math.round(this.config.bleed * this.config.scale) || 0;
    }

    get bleedStrategy() {
        return this._bleedStrategy ??= createBleedStrategy(this.config.bleedStyle);
    }

    get extension() {
        return this.config.imageType;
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
        for await (const { card, cardCanvas } of cardSheetArtifact.cardOutputs({
            scale: this.config.scale
        })) {
            const baseCard = card.card.baseCard;
            const filePath = this.getFilePath(baseCard, card);
            const artifact = new CardImageArtifact(
                baseCard,
                card.faceKey,
                this.bleedStrategy.apply(cardCanvas, this.bleedPixels),
                this.config
            );
            yield { filePath, artifact };
        }
    }

    getOutputCount() {
        return window.activeProject.cards.reduce((total, card) => {
            return total + 1 + (Object.hasOwn(card, 'back') ? 1 : 0);
        }, 0);
    }
}
