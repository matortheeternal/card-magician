import makeStampOptions from './src/stampOptions.js';

const L = localize('module-M15-stamp');

export default class StampModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'cardStamp',
            type: 'nested-menu',
            label: L`Stamp`,
            options: makeStampOptions(),
            default: 'autodetect',
            load: ({ cardStamp }) => activeGame.stamps.replaceRetired(cardStamp)
        }];
    }

    async init() {
        this.stampField = this.fields[0];
        this.loadImages();
    }

    loadImages() {
        for (const option of this.selectableOptions)
            this.loadImage(option);
    }

    refreshOptions() {
        this.stampField.options = makeStampOptions();
        this.loadImages();
        changed(this.stampField);
    }

    get selectableOptions() {
        return this.stampField.options
            .flatMap(option => option.items ?? [option])
            .filter(option => option.id);
    }

    loadImage(option) {
        if (!option.imagePath) return;
        option.imageUrl = this.resolveAsset(option.imagePath);
    }

    findOption(id) {
        return this.selectableOptions.find(option => option.id === id);
    }

    resolveStamp(card) {
        return this.findOption(card.resolved.cardStamp);
    }

    async updateStamp(card) {
        card.resolvedStamp = this.resolveStamp(card) ?? null;
        changed(card, 'resolvedStamp');
        await this.prepareBacking(card);
        this.requestRender();
    }

    async prepareBacking(card) {}

    bind(card, watch) {
        watch(card, ['cardStamp', 'rarity'], () => this.updateStamp(card));
        watch(activeProject, ['defaultStamp', 'stampBehavior'],
              () => this.defaultStampChanged(card)
        );
        watch(activeGame.stamps, 'customKinds', () => this.stampsChanged(card));
    }

    async defaultStampChanged(card) {
        changed(this.stampField);
        await this.updateStamp(card);
    }

    async stampsChanged(card) {
        this.refreshOptions();
        await this.updateStamp(card);
    }

    render(card) {
        const stamp = card.resolvedStamp;
        if (!stamp?.imageUrl) return;
        return (
            `<div class="card-stamp ${stamp.backing}">
                ${this.renderBacking(card)}
                <img class="stamp" src="${stamp.imageUrl}" />
            </div>`
        );
    }

    renderBacking() {
        return '<div class="stamp-backing"></div>';
    }
}
