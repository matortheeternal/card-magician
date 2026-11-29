const SLICE_MS = 6;
const yieldToUI = () => new Promise(resolve => {
    setTimeout(resolve, 0);
});

export default class ProjectKeywordIndex {
    #generation = 0;
    pending = false;

    constructor(project) {
        this.project = project;
    }

    prepare() {
        this.pending = this.project.cards.some(card => !card.keywords);
    }

    start() {
        if (!this.pending) return;
        const generation = ++this.#generation;
        void this.run(generation);
    }

    invalidate() {
        for (const card of this.project.cards) card.deferKeywords(this.project);
        this.prepare();
        this.start();
    }

    async run(generation) {
        await yieldToUI();
        const current = () =>
            this.project === window.activeProject && generation === this.#generation;
        if (!current()) return;
        let deadline = performance.now() + SLICE_MS;
        for (const card of [...this.project.cards]) {
            this.index(card);
            if (performance.now() < deadline) continue;
            await yieldToUI();
            if (!current()) return;
            deadline = performance.now() + SLICE_MS;
        }
        this.pending = false;
        changed(this.project, 'keywordIndexPending');
    }

    index(card) {
        if (card.keywords) return;
        try {
            card.updateKeywords(this.project);
        } catch (error) {
            console.error('Could not index keywords for', card.baseName, error);
            card.keywords = [];
        }
    }
}
