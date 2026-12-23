import ReactiveComponent from '../ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { replaceTrailingToken, trailingToken } from './trailingToken.js';
import './ArtSuggestionMenu.js';

const L = localize('art-search-bar');
const SUGGEST_DELAY = 150;
const MIN_SUGGEST_LENGTH = 2;

function firstImage(files) {
    return [...files].find(file => file.type.startsWith('image/'));
}

export default class ArtSearchBar extends ReactiveComponent {
    suggest = async () => [];
    #submittedText = '';

    get input() { return this.querySelector('sl-input'); }
    get menu() { return this.querySelector('cm-art-suggestion-menu'); }
    get fileInput() { return this.querySelector('input[type="file"]'); }
    get value() { return this.input.value; }
    set value(text) { this.input.value = text; }

    get isTyping() {
        return this.input.matches(':focus-within') && this.value !== this.#submittedText;
    }

    get keyHandlers() {
        return {
            ArrowDown: () => this.menu.move(1),
            ArrowUp: () => this.menu.move(-1),
            Escape: () => this.menu.close(),
            Tab: () => this.menu.pickActive(),
            Enter: event => this.onEnter(event)
        };
    }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        const hint = L`Describe art, name a card or set, or drop an image`;
        const stackHint = L`Keep this search and add another on top (Shift+Enter)`;
        this.innerHTML = `
            <div class="art-search-field">
                <sl-input size="large" pill autocomplete="off" spellcheck="false"
                    placeholder="${esc(hint)}">
                    <sl-icon name="search" slot="prefix"></sl-icon>
                    <sl-icon-button name="image" slot="suffix"
                        label="${esc(L`Search by image`)}"
                        data-click-action="pickImage"></sl-icon-button>
                </sl-input>
                <cm-art-suggestion-menu></cm-art-suggestion-menu>
            </div>
            <sl-button size="large" pill variant="primary" data-click-action="search">
                ${L`Search`}
            </sl-button>
            <sl-tooltip content="${esc(stackHint)}">
                <sl-button size="large" pill data-click-action="stack">
                    <sl-icon name="layers" slot="prefix"></sl-icon>${L`Stack`}
                </sl-button>
            </sl-tooltip>
            <input type="file" accept="image/*" hidden>`;
    }

    bind() {
        const suggest = (() => this.loadSuggestions()).debounce(SUGGEST_DELAY);
        this.handleEvents('click', {
            search: () => this.submit('cm-art-search'),
            stack: () => this.submit('cm-art-search-stack'),
            pickImage: () => this.fileInput.click()
        });
        this.input.addEventListener('sl-input', suggest);
        this.input.addEventListener('sl-blur', () => this.menu.close());
        this.input.addEventListener('keydown', event => this.onKeyDown(event));
        this.input.addEventListener('paste', event => this.onPaste(event));
        this.fileInput.addEventListener('change', () => this.chooseFile());
        this.on('cm-art-suggestion-pick', ({ detail }) => {
            this.value = replaceTrailingToken(this.value, detail.suggestion.insert);
            this.input.focus();
        });
    }

    focus() {
        this.input.focus();
    }

    submit(eventName) {
        this.menu.close();
        this.#submittedText = this.value;
        this.emit(eventName, { query: this.value });
    }

    onKeyDown(event) {
        if (this.keyHandlers[event.key]?.(event)) event.preventDefault();
    }

    onEnter({ shiftKey }) {
        if (this.menu.pickActive()) return true;
        this.submit(shiftKey ? 'cm-art-search-stack' : 'cm-art-search');
        return true;
    }

    onPaste(event) {
        const file = firstImage(event.clipboardData.files);
        if (!file) return;
        event.preventDefault();
        this.emit('cm-art-search-image', { file });
    }

    chooseFile() {
        const file = firstImage(this.fileInput.files);
        this.fileInput.value = '';
        if (file) this.emit('cm-art-search-image', { file });
    }

    async loadSuggestions() {
        const text = this.value;
        const { value } = trailingToken(text);
        const isLongEnough = value.length >= MIN_SUGGEST_LENGTH;
        const suggestions = isLongEnough ? await this.suggest(value) : [];
        if (this.value === text && this.isTyping) this.menu.show(suggestions);
    }
}

customElements.define('cm-art-search-bar', ArtSearchBar);
