import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('rules-text-toolbar');

export default class RulesTextToolbar extends ReactiveComponent {
    configure(model, config) {
        this.model = model;
        this.config = config;
    }

    connectedCallback() {
        this.render();
        this.bind();
    }

    get extraSymbols() {
        return this.querySelector('[data-extra-symbols]');
    }

    bind() {
        this.on('pointerdown', event => {
            if (event.target.closest('button')) event.preventDefault();
        });
    }

    emitEdit(command) {
        this.emit('rules-text-edit', { edit: command.edit });
    }

    renderCommand(command) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = command.glyph;
        if (command.className) button.classList.add(command.className);
        const label = command.label();
        button.title = command.shortcut ? `${label} (${command.shortcut.label})` : label;
        button.setAttribute('aria-label', label);
        if (command.shortcut)
            button.setAttribute('aria-keyshortcuts', command.shortcut.label);
        if (command.symbol) {
            const symbols = this.model.parseSymbols?.(command.symbol);
            const glyph = symbols?.length && this.model.symbolsToHTML?.(symbols);
            if (glyph) button.innerHTML = glyph;
        }
        button.addEventListener('click', () => this.emitEdit(command));
        return button;
    }

    renderMoreSymbols() {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '…';
        button.title = L`More symbols`;
        button.setAttribute('aria-label', button.title);
        button.setAttribute('aria-expanded', 'false');
        button.addEventListener('click', () => {
            this.extraSymbols.hidden = !this.extraSymbols.hidden;
            button.setAttribute('aria-expanded', String(!this.extraSymbols.hidden));
        });
        return button;
    }

    renderReminderActions() {
        const auto = document.createElement('button');
        auto.type = 'button';
        auto.title = L`Auto-add reminder text`;
        auto.setAttribute('aria-label', auto.title);
        const icon = document.createElement('ltc-icon');
        icon.src = '/icons/pencil-sparkles.svg';
        auto.append(icon);
        auto.addEventListener('click', () => this.emit('rules-text-auto-reminders'));

        const configure = document.createElement('button');
        configure.type = 'button';
        const label = document.createElement('span');
        label.textContent = L`Reminder text`;
        const shortLabel = document.createElement('span');
        shortLabel.className = 'short-label';
        shortLabel.textContent = L`RT`;
        configure.append(label, shortLabel);
        configure.title = L`Configure reminder text`;
        configure.setAttribute('aria-label', configure.title);
        configure.addEventListener('click', () =>
            this.emit('rules-text-configure-reminders'));
        return [auto, configure];
    }

    renderStructures() {
        const select = document.createElement('select');
        const label = L`Structure`;
        select.setAttribute('aria-label', label);
        const placeholder = new Option(label, '', true, true);
        placeholder.disabled = true;
        select.add(placeholder);
        for (const command of this.config.structures)
            select.add(new Option(command.label(), command.id));
        select.addEventListener('change', () => {
            const command = this.config.structures.find(({ id }) => id === select.value);
            select.value = '';
            if (command) this.emitEdit(command);
        });
        return select;
    }

    render() {
        const { primary, extra = [], structures = [] } = this.config;
        this.setAttribute('role', 'group');
        this.setAttribute('aria-label', L`Rules text editing tools`);
        const row = document.createElement('div');
        row.append(...primary.map(command => this.renderCommand(command)));
        if (extra.length) row.append(this.renderMoreSymbols());
        if (this.config.reminders) row.append(...this.renderReminderActions());
        if (structures.length) row.append(this.renderStructures());
        const extraRow = document.createElement('div');
        extraRow.dataset.extraSymbols = '';
        extraRow.hidden = true;
        extraRow.append(...extra.map(command => this.renderCommand(command)));
        this.replaceChildren(row, extraRow);
    }
}

customElements.define('cm-rules-text-toolbar', RulesTextToolbar);
