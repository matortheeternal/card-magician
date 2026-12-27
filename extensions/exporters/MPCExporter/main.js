import CardImagesExporter from '../CardImagesExporter/main.js';
import { bleedStrategyOptions } from '../CardImagesExporter/src/bleed/bleedStrategies.js';
import { resolutionOptions } from '../CardImagesExporter/src/resolution.js';
import { createCardBackLayout } from './src/cardBacks/cardBackLayouts.js';

const L = localize('mpc-exporter');
const MPC_BLEED = '18';
const MPC_CONFIG = Object.freeze({ imageType: 'png', bleed: MPC_BLEED });
const SCALES = ['2', '3', '4'];
const FRONTS_FOLDER = 'fronts';
const BACKS_FOLDER = 'backs';

export default class MPCExporter extends CardImagesExporter {
    static get options() {
        return [{
            id: 'scale',
            label: L`Resolution`,
            type: 'select',
            default: '3',
            options: resolutionOptions(SCALES, MPC_BLEED),
            hint: L`The resolution card images are exported at, including bleed. Higher
                    resolutions print sharper, but take longer to export and upload.`
        }, {
            id: 'bleedStyle',
            label: L`Bleed Style`,
            type: 'select',
            default: 'stretch',
            options: bleedStrategyOptions(),
            hint: L`How the bleed around exported images is filled.`
        }];
    }

    constructor(config, metadata) {
        super({ ...config, ...MPC_CONFIG }, metadata);
    }

    get cardBacks() {
        return this._cardBacks ??= createCardBackLayout(this);
    }

    get cardBackPath() {
        return `${BACKS_FOLDER}/${super.cardBackPath}`;
    }

    frontPath(baseCard) {
        return `${FRONTS_FOLDER}/${baseCard.baseName}.${this.extension}`;
    }

    backPath(baseCard) {
        return `${BACKS_FOLDER}/${baseCard.baseName} - back.${this.extension}`;
    }

    getFilePath(baseCard, card) {
        const isBack = card.faceKey === 'back';
        return isBack ? this.backPath(baseCard) : this.frontPath(baseCard);
    }

    /**
     * @param {CardSheetArtifact} cardSheetArtifact
     * @yields {Promise<OutputItem>}
     */
    async *transform(cardSheetArtifact) {
        const outputs = cardSheetArtifact.cardOutputs(this.cardSize);
        for await (const output of outputs) {
            yield this.cardImageOutput(output);
            yield* this.cardBacks.faceOutputs(output.card);
        }
        yield* this.cardBacks.sharedOutputs();
    }

    getOutputCount() {
        return this.faceCount + this.cardBacks.outputCount;
    }
}
