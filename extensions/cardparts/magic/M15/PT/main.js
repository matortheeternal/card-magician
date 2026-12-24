import isNotched from '../Frame/src/isNotched.js';

const L = localize('module-M15-pt');

export default class PTModule extends CardMagicianModule {
    static createFields() {
        return [
            { id: 'power', label: L`Power` },
            { id: 'toughness', label: L`Toughness` },
            { id: 'showPT' },
        ];
    }

    async init(card) {
        card.showPT = Boolean(card.toughness || card.power);
    }

    async updatePT(card) {
        changed(card, 'showPT');
        await this.updateFrontNotchPt(card);
        this.requestRender({ render: 'renderPT' });
    }

    updateFrontNotchPt(card) {
        if (card.id !== 'back') return;
        const frontCard = card.parent().front;
        frontCard.showNotchPT = card.showPT && isNotched(frontCard);
        frontCard.notchPtText = `${card.power}/${card.toughness}`;
        changed(frontCard, 'showNotchPT');
        changed(frontCard, 'notchPtText');
    }

    bind(card, watch) {
        watch(card, ['toughness', 'power'], () => this.updatePT(card));
        watch(card, ['showPT'], () => this.requestRender({ render: 'renderPT' }));
        watch(card, ['showNotchPT'],
              () => this.requestRender({ render: 'renderNotchPT' })
        );
        if (card.id === 'front') {
            watch(card, ['rulesText', 'faceSymbol'], () => {
                const backCard = card.parent()?.back;
                if (backCard) this.updateFrontNotchPt(backCard);
            });
        }
    }

    renderPT(card) {
        if (!card.showPT) return;
        return (
            `<div class="pt-text">
                <span>${this.escapeHTML(card.power)}</span>
                <span class="d">/</span>
                <span>${this.escapeHTML(card.toughness)}</span>
            </div>`
        );
    }

    renderNotchPT(card) {
        if (!card.showNotchPT) return;
        return (
            `<div class="notch-pt-text">${this.escapeHTML(card.notchPtText)}</div>`
        );
    }
}
