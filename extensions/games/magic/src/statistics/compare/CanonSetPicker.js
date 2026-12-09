import { listCanonSets } from '../../domain/canonSets/canonSetSource.js';

const L = localize('game-magic-statistics');

function setOption(set) {
    const option = document.createElement('sl-option');
    option.value = set.code;
    option.textContent = L`${set.name} (${set.code.toUpperCase()})`;
    return option;
}

export default class CanonSetPicker extends window.ReactiveComponent {
    get select() { return this.querySelector('sl-select'); }

    get value() { return this.select.value; }
    set value(code) { this.select.value = code ?? ''; }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <sl-select size="small" hoist label="${L`Compare with`}"
                placeholder="${L`Loading canon sets…`}" disabled></sl-select>`;
    }

    bind() {
        this.on('sl-change', event => {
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
        this.select.replaceChildren(...sets.map(setOption));
        this.select.placeholder = L`Choose a canon set`;
        this.select.disabled = false;
    }

    setName(code) {
        return this.sets?.find(set => set.code === code)?.name;
    }
}

customElements.define('cm-canon-set-picker', CanonSetPicker);
