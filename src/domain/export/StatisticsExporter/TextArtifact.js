import ExportArtifact from '../ExportArtifact.js';

export default class TextArtifact extends ExportArtifact {
    constructor(content) {
        super();
        this.content = content;
    }

    async toBuffer() {
        return this.content;
    }
}
