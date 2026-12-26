import ReactiveComponent from '../ReactiveComponent.js';
import { PACK_SCALES } from '../../../domain/statistics/packStatistics.js';

const L = localize('statistics');

function scaleButton({ packs, label }) {
    return `<ltc-radio variant="button" value="${packs}">${label()}</ltc-radio>`;
}

export default class PackScale extends ReactiveComponent {
    get radioGroup() { return this.querySelector('ltc-radio-group'); }

    set packs(packs) { this.radioGroup.value = String(packs); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <ltc-radio-group size="small" value="1" label="${L`Expected copies`}">
                ${PACK_SCALES.map(scaleButton).join('')}
            </ltc-radio-group>`;
    }

    bind() {
        this.on('change', () => {
            this.emit('pack-scale-changed', { packs: Number(this.radioGroup.value) });
        });
    }
}

customElements.define('cm-pack-scale', PackScale);
