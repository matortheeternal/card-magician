function negate(query) {
    const hasSpace = query.includes(' ');
    const alreadyWrapped = query.startsWith('(') && query.endsWith(')');
    if (hasSpace && !alreadyWrapped) return `-(${query})`;
    return '-' + query;
}

export default class FilterGroup extends ReactiveComponent {
    #model = null;
    selected = [];

    connectedCallback() {
        this.render();
        this.renderOptions();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            selectPreset: event => {
                const button = event.target.closest('ltc-button');
                if (!button) return;
                const query = button.dataset.query;
                const oldSelected = this.selected.slice();
                if (button.getAttribute('variant') === 'outline') {
                    const targetColor = button.getAttribute('color');
                    const queryToRemove = targetColor === 'danger'
                        ? negate(query)
                        : query;
                    this.selected.remove(queryToRemove);
                    button.removeAttribute('variant');
                    button.removeAttribute('color');
                    this.emit('cm-select-preset', oldSelected);
                    return;
                }
                if (!this.model.allowMultiple) this.clear();
                this.selected.push(event.ctrlKey ? negate(query) : query);
                button.setAttribute('variant', 'outline');
                const color = event.ctrlKey ? 'danger' : 'success';
                button.setAttribute('color', color);
                this.emit('cm-select-preset', oldSelected);
            }
        });
    }

    get optionsContainer() {
        return this.querySelector('.options-container');
    }

    get model() {
        return this.#model;
    }

    set model(value) {
        this.#model = value;
        this.render();
        this.renderOptions();
    }

    get dynamicOptions() {
        return (this.model?.dynamic?.() || []);
    }

    get options() {
        if (!this.model) return [];
        return Array.prototype.concat(
            this.model.options || [],
            this.dynamicOptions.slice(0, this.model?.dynamicCount || 0)
        );
    }

    renderOptions() {
        for (const option of this.options) {
            const btn = document.createElement('ltc-button');
            btn.setAttribute('size', 'small');
            btn.setAttribute('pill', '');
            btn.textContent = option.label || option.symbol;
            btn.setAttribute('data-query', option.q);
            btn.setAttribute('data-click-action', 'selectPreset');
            if (option.hint) btn.setAttribute('title', option.hint);
            this.optionsContainer.append(btn);
        }
    }

    render() {
        if (!this.model) return;
        this.innerHTML = (
            `<h2>${this.model.label}</h2>
            <div class="options-container"></div>`
        );
    }

    clear() {
        this.selected = [];
        const buttons = this.querySelectorAll('ltc-button[data-query]');
        for (const button of buttons) {
            button.removeAttribute('variant');
            button.removeAttribute('color');
        }
    }
}

customElements.define('cm-filter-group', FilterGroup);
