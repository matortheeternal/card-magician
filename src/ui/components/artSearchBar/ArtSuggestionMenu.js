import ReactiveComponent from '../ReactiveComponent.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('art-suggestion-menu');

function kindLabel(kind) {
    const labels = {
        card: L`Card`,
        set: L`Set`,
        subtype: L`Type`,
        artist: L`Artist`,
        tag: L`Tag`
    };
    return labels[kind] ?? kind;
}

function renderOption({ kind, label, detail }, index) {
    return `<div role="option" data-click-action="pick" data-index="${index}">
        <small class="text-muted">${escapeHTML(kindLabel(kind))}</small>
        <span>${escapeHTML(label)}</span>
        <small class="text-muted">${escapeHTML(detail)}</small>
    </div>`;
}

export default class ArtSuggestionMenu extends ReactiveComponent {
    #suggestions = [];
    #activeIndex = -1;

    get options() { return [...this.querySelectorAll('[role="option"]')]; }

    connectedCallback() {
        this.setAttribute('role', 'listbox');
        this.hidden = true;
        this.on('mousedown', event => event.preventDefault());
        this.handleEvents('click', {
            pick: event => {
                this.pick(Number(event.target.closest('[data-index]').dataset.index));
            }
        });
    }

    show(suggestions) {
        this.#suggestions = suggestions;
        this.#activeIndex = -1;
        this.innerHTML = suggestions.map(renderOption).join('');
        this.hidden = !suggestions.length;
    }

    close() {
        this.show([]);
    }

    move(step) {
        if (this.hidden) return false;
        const { length } = this.#suggestions;
        const start = this.#activeIndex < 0 && step < 0 ? 0 : this.#activeIndex;
        this.#activeIndex = (start + step + length) % length;
        for (const [index, option] of this.options.entries())
            option.setAttribute('aria-selected', String(index === this.#activeIndex));
        this.options[this.#activeIndex].scrollIntoView({ block: 'nearest' });
        return true;
    }

    pickActive() {
        if (this.hidden || this.#activeIndex < 0) return false;
        this.pick(this.#activeIndex);
        return true;
    }

    pick(index) {
        const suggestion = this.#suggestions[index];
        this.close();
        this.emit('cm-art-suggestion-pick', { suggestion });
    }
}

customElements.define('cm-art-suggestion-menu', ArtSuggestionMenu);
