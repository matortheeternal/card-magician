import ReactiveComponent from '../ReactiveComponent.js';
import { PACK_SCALES } from '../../../domain/statistics/packStatistics.js';

const L = localize('statistics');

function scaleButton({ packs, label }) {
    return `<sl-radio-button value="${packs}">${label()}</sl-radio-button>`;
}

export default class PackScale extends ReactiveComponent {
    get radioGroup() { return this.querySelector('sl-radio-group'); }

    set packs(packs) { this.radioGroup.value = String(packs); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <sl-radio-group size="small" value="1" label="${L`Expected copies`}">
                ${PACK_SCALES.map(scaleButton).join('')}
            </sl-radio-group>`;
    }

    bind() {
        this.on('sl-change', () => {
            this.emit('pack-scale-changed', { packs: Number(this.radioGroup.value) });
        });
    }
}

customElements.define('cm-pack-scale', PackScale);
