import DraftmancerArtifact from './src/DraftmancerArtifact.js';

const L = localize('draftmancer-exporter');

export default class DraftmancerExporter extends CardMagicianExporter {
    saveOutputs = true;

    static get options() {
        return [{
            id: 'baseUrl',
            label: L`Base URL Path`,
            default: 'https://raw.githubusercontent.com/[username]/[repo]/'
                + 'refs/heads/main/dist',
            hint: L`The base URL where the project's dist folder will be hosted.`
        }, {
            id: 'withReplacement',
            label: L`Draft With Replacement`,
            type: 'checkbox',
            default: true,
            hint: L`Allows each card to appear any number of times in a draft.
                    Disable to include each card only once.`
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
