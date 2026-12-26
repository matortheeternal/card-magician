import { listCanonSets } from '../../domain/canonSets/canonSetSource.js';

const L = localize('game-magic-statistics');

function renderSetOption(option, set) {
    option.value = set.code;
    option.textContent = L`${set.name} (${set.code.toUpperCase()})`;
}

export default class CanonSetPicker extends window.ReactiveComponent {
    get select() { return this.querySelector('ltc-select'); }

    get value() { return this.select.value; }
    set value(code) { this.select.value = code ?? ''; }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <ltc-select size="small" label="${L`Compare with`}"
                placeholder="${L`Loading canon sets…`}" disabled></ltc-select>`;
    }

    bind() {
        this.on('change', event => {
            if (event.target !== this.select) return;
            event.stopPropagation();
            this.emit('canon-set-change', { code: this.select.value });
        });
    }

    load() {
        this.loading ??= this.loadSets();
        return this.loading;
    }

    async loadSets() {
        try {
            this.showSets(await listCanonSets());
        } catch (error) {
            this.loading = null;
            this.select.placeholder = L`Scryfall could not be reached`;
            throw error;
        }
    }

    showSets(sets) {
        this.sets = sets;
        this.select.provision({ items: sets, render: renderSetOption });
        this.select.placeholder = L`Choose a canon set`;
        this.select.disabled = false;
    }

    setName(code) {
        return this.sets?.find(set => set.code === code)?.name;
    }
}

customElements.define('cm-canon-set-picker', CanonSetPicker);
