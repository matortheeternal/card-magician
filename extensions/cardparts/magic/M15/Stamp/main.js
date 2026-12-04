import makeStampOptions from './src/stampOptions.js';

const L = localize('module-M15-stamp');

export default class StampModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'cardStamp',
            type: 'nested-menu',
            label: L`Stamp`,
            options: makeStampOptions(),
            default: 'autodetect'
        }];
    }

    async init() {
        this.stampField = this.fields[0];
        for (const option of this.selectableOptions)
            this.loadImage(option);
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
        const option = this.findOption(card.cardStamp);
        return option?.compute
            ? this.findOption(option.compute(card))
            : option;
    }

    updateStamp(card) {
        card.resolvedStamp = this.resolveStamp(card) ?? null;
        changed(card, 'resolvedStamp');
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['cardStamp', 'rarity'], () => this.updateStamp(card));
        watch(activeProject, ['defaultStamp', 'stampBehavior'],
              () => this.updateStamp(card)
        );
    }

    render(card) {
        const stamp = card.resolvedStamp;
        if (!stamp?.imageUrl) return;
        return (
            `<div class="card-stamp ${stamp.backing}">
                <div class="stamp-backing"></div>
                <img class="stamp" src="${stamp.imageUrl}" />
            </div>`
        );
    }
}
