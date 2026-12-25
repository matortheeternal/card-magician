import ClassicFooterModule from '../../Classic/ClassicFooter/main.js';
import autoOption from '../../M15/Frame/src/autoOption.js';

const L = localize('module-alpha-footer');

function computeCopyrightLine(card) {
    return card.activeFrame?.()?.printsCopyright ? 'standard' : 'disabled';
}

export default class AlphaFooterModule extends ClassicFooterModule {
    static createOptions() {
        return [{
            id: 'copyrightLine',
            type: 'select',
            label: L`Copyright Line`,
            options: [
                autoOption(computeCopyrightLine),
                { id: 'standard',   name: L`Standard` },
                { id: 'disabled',   name: L`Disabled` },
            ]
        }];
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['copyrightLine', 'activeFrame'], () => {
            this.requestRender({ render: 'renderInfo' });
            this.requestRender({ render: 'renderLegal' });
        });
    }

    showsCopyright(card) {
        return card.resolved.copyrightLine === 'standard';
    }

    illustratorCredit(card, illustrator) {
        return this.showsCopyright(card)
            ? L`Illus. ${illustrator}`
            : L`Illus. © ${illustrator}`;
    }

    renderInfo(card) {
        const credit = super.renderInfo(card);
        const isOnlyCredit = Boolean(credit) && !this.showsCopyright(card);
        return isOnlyCredit ? `<span class="only-credit">${credit}</span>` : credit;
    }

    renderLegal(card) {
        return this.showsCopyright(card) ? this.legalText(card) || '' : '';
    }
}
