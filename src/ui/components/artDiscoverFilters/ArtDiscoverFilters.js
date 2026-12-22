import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('art-discover-filters');

function categoryLabels() {
    return {
        canon: L`Card art already printed`,
        photos: L`Photos`,
        notArt: L`Not art`,
        social: L`Social media posts`,
        concept: L`Concept and model sheets`,
        branded: L`Branded images`,
        mature: L`Mature images`,
        flagged: L`Flagged images`
    };
}

export const DISCOVER_CATEGORIES = Object.keys(categoryLabels());

function countLabel(count) {
    return count ? ` (${count.toLocaleString()})` : '';
}

export default class ArtDiscoverFilters extends ReactiveComponent {
    model = Object.fromEntries(DISCOVER_CATEGORIES.map(id => [id, true]));
    fields = [];
    #hidden = {};

    get exclude() {
        return DISCOVER_CATEGORIES.filter(id => this.model[id]);
    }

    connectedCallback() {
        this.dataset.formProvider = '';
        this.render();
        this.on('cm-field-changed', () => {
            this.emit('cm-art-exclude-change', { exclude: this.exclude });
        });
    }

    update(hidden) {
        this.#hidden = hidden;
        this.render();
    }

    render() {
        const labels = categoryLabels();
        this.fields = DISCOVER_CATEGORIES.map(id => ({
            id, type: 'switch', size: 'small',
            label: labels[id] + countLabel(this.#hidden[id])
        }));
        const switches = DISCOVER_CATEGORIES
            .map(id => `<form-field field-id="${id}"></form-field>`).join('');
        this.innerHTML = `
            <header><strong>${L`Hide`}</strong></header>
            <section>${switches}</section>`;
    }
}

customElements.define('cm-art-discover-filters', ArtDiscoverFilters);
