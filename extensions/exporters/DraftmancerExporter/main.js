import DraftmancerArtifact from './src/DraftmancerArtifact.js';

const L = localize('draftmancer-exporter');

export default class DraftmancerExporter extends CardMagicianExporter {
    saveOutputs = true;

    static get options() {
        return [{
            id: 'baseUrl',
            label: L`Base URL Path`,
            urlRole: 'dist',
            default: 'https://raw.githubusercontent.com/[username]/[repo]/'
                + 'refs/heads/main/dist',
            hint: L`The base URL where the project's dist folder will be hosted.`
        }, {
            id: 'withReplacement',
            label: L`Card Copies in Draft`,
            type: 'select',
            default: 'withReplacement',
            options: [
                { id: 'withReplacement', name: L`Unlimited (with replacement)` },
                { id: 'withoutReplacement', name: L`One copy each (without replacement)` }
            ],
            hint: L`Controls whether each card can appear any number of times in a draft
                    or only once.`
        }];
    }

    get fileName() {
        return `${window.activeProject.setCode || 'set'}.txt`;
    }

    async *produce() {
        const artifact = new DraftmancerArtifact(this.config);
        yield { filePath: this.fileName, artifact };
    }

    getOutputCount() {
        return 1;
    }
}
