import ReactiveComponent from '../ReactiveComponent.js';
import TagSuggestionState from './TagSuggestionState.js';
import TagSuggestionTreeViewport from './TagSuggestionTreeViewport.js';

const L = localize('tag-suggestion-tree');

export default class TagSuggestionTree extends ReactiveComponent {
    static tagName = 'cm-tag-suggestion-tree';
    #state = new TagSuggestionState();
    #viewport = null;

    get groups() {
        return this.#state.groups;
    }

    set groups(groups) {
        this.#state.reset(groups);
        if (this.isConnected) this.refresh();
    }

    get tree() {
        return this.querySelector('[role="tree"]');
    }

    get emptyMessage() {
        return this.querySelector('.suggestion-empty');
    }

    get tagItems() {
        return this.querySelectorAll('.suggestion-group');
    }

    get decisions() {
        return this.#state.decisions();
    }

    connectedCallback() {
        this.render();
        this.#viewport = new TagSuggestionTreeViewport(
            this, this.tree, this.#state,
            () => this.emit('cm-suggestion-selection-change')
        );
        this.refresh();
    }

    disconnectedCallback() {
        this.#viewport?.disconnect();
        this.#viewport = null;
        super.disconnectedCallback();
    }

    refresh() {
        const empty = !this.#state.groups.length;
        this.emptyMessage.hidden = !empty;
        this.tree.hidden = empty;
        if (empty) {
            this.#viewport?.clearElements();
            return;
        }
        this.#viewport?.reset();
    }

    render() {
        this.innerHTML = (
            `<p class="suggestion-empty" hidden>
                ${L`No new tag suggestions for these cards.`}
            </p>
            <div role="tree" tabindex="0" aria-multiselectable="true"
                 aria-label="${L`Tag suggestions`}"></div>`
        );
    }
}

customElements.define(TagSuggestionTree.tagName, TagSuggestionTree);
