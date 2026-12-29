import autoOption from '../../M15/Frame/src/autoOption.js';
import resolveTypeIcon from './src/resolveTypeIcon.js';

const L = localize('module-future-type-icon');

function computeTypeIcon(card) {
    return resolveTypeIcon(card.superType);
}

export default class FutureTypeIconModule extends CardMagicianModule {
    static createOptions() {
        return [{
            id: 'typeIcon',
            type: 'select',
            label: L`Type Icon`,
            options: [
                autoOption(computeTypeIcon),
                { id: 'artifact',     name: L`Artifact` },
                { id: 'creature',     name: L`Creature` },
                { id: 'enchantment',  name: L`Enchantment` },
                { id: 'instant',      name: L`Instant` },
                { id: 'land',         name: L`Land` },
                { id: 'multitype',    name: L`Multitype` },
                { id: 'planeswalker', name: L`Planeswalker` },
                { id: 'sorcery',      name: L`Sorcery` },
                { id: 'none',         name: L`None` },
            ]
        }];
    }

    iconUrl(icon, tone) {
        return new URL(`./assets/${icon}_${tone}.webp`, import.meta.url).pathname;
    }

    updateIcon(card) {
        const icon = card.resolved.typeIcon;
        if (!icon || icon === 'none') {
            this.iconHTML = '';
            this.requestRender();
            return;
        }
        const tone = card.activeFrame?.()?.iconTone || 'black';
        const url = this.iconUrl(icon, tone);
        this.iconHTML = `<img src="${url}" alt="">`;
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['typeIcon', 'superType', 'activeFrame'],
              () => this.updateIcon(card)
        );
    }

    render() {
        return this.iconHTML || '';
    }
}
