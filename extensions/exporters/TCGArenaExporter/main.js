import CardsArtifact from './src/CardsArtifact.js';
import GameFileArtifact from './src/GameFileArtifact.js';

const L = localize('tcg-arena-exporter');

export default class TCGArenaExporter extends CardMagicianExporter {
    saveOutputs = true;

    static get options() {
        return [{
            id: 'baseUrl',
            label: L`Base URL Path`,
            default: 'https://raw.githubusercontent.com/[username]/[repo]/'
                + 'refs/heads/main/dist',
            hint: L`The base URL where the project's dist folder will be hosted.`
        }, {
            id: 'cardBackUrl',
            label: L`Card Back URL`,
            default: '',
            hint: L`Optional URL for the default card back image in gamefile.json.
                    Leave blank to default to images/back.png under the base URL.`
        }, {
            id: 'manaMode',
            label: L`Mana Cost Format`,
            type: 'select',
            default: 'advanced',
            options: [
                { id: 'advanced', name: L`Advanced (colored mana and autopay)` },
                { id: 'numeric', name: L`Simple (numeric cost only)` }
            ],
            hint: L`Advanced mode writes curly-brace mana costs and land mana abilities
                    for TCG Arena autopay.`
        }, {
            id: 'includeGameFile',
            label: L`Game File`,
            type: 'select',
            default: 'yes',
            options: [
                { id: 'yes', name: L`Export cards.json and gamefile.json` },
                { id: 'no', name: L`Export cards.json only` }
            ],
            hint: L`Generates a starter gamefile.json configured for Constructed and
                    Limited play alongside cards.json.`
        }];
    }

    get shouldIncludeGameFile() {
        return this.config.includeGameFile !== 'no';
    }

    async *produce() {
        yield {
            filePath: 'cards.json',
            artifact: new CardsArtifact(this.config)
        };
        if (!this.shouldIncludeGameFile) return;
        yield {
            filePath: 'gamefile.json',
            artifact: new GameFileArtifact(this.config, this.folder)
        };
    }

    getOutputCount() {
        return this.shouldIncludeGameFile ? 2 : 1;
    }
}
