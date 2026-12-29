import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { imageCountLabel } from '../artBrowser/imageCountLabel.js';

const L = localize('art-inbox-bar');

function renderOption(root, primary) {
    const label = root === primary ? L`${root.name} (primary)` : root.name;
    return `<ltc-option value="${esc(root.id)}">${escapeHTML(label)}</ltc-option>`;
}

function moveLabel(count, isSelection) {
    const images = imageCountLabel(count);
    return isSelection ? L`Move ${images}` : L`Move all ${images}`;
}

function renderSelect(targets, primary, chosen) {
    const options = targets.map(root => renderOption(root, primary)).join('');
    return `<ltc-select size="small" label="${esc(L`Move to`)}" label-position="start"
        value="${esc(chosen?.id ?? '')}">${options}</ltc-select>`;
}

function renderButton(count, isSelection, isDisabled) {
    return `<ltc-button size="small" color="primary" data-click-action="move"
        ${isDisabled ? 'disabled' : ''}>${moveLabel(count, isSelection)}</ltc-button>`;
}

export default class ArtInboxBar extends ReactiveComponent {
    #targets = [];
    #assets = [];
    #isSelection = false;
    #chosenId = '';

    get targetSlot() { return this.querySelector('.art-inbox-target'); }
    get moveSlot() { return this.querySelector('.art-inbox-move'); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        const hint = L`Saved with Art Courier`;
        this.innerHTML = `
            <p><strong>${L`Inbox`}</strong>
                <small class="text-muted">${escapeHTML(hint)}</small></p>
            <span class="art-inbox-target"></span>
            <span class="art-inbox-move"></span>`;
    }

    bind() {
        this.handleEvents('click', { move: () => this.move() });
        this.on('change', event => {
            this.#chosenId = event.target.value;
            this.renderButton();
        });
    }

    get chosenTarget() {
        return this.#targets.find(root => root.id === this.#chosenId) ?? this.#targets[0];
    }

    showTargets(targets, primary) {
        this.#targets = targets;
        this.targetSlot.innerHTML = renderSelect(targets, primary, this.chosenTarget);
        this.renderButton();
    }

    showAssets(shown, selection) {
        this.#isSelection = selection.length > 0;
        this.#assets = this.#isSelection
            ? selection
            : shown.filter(asset => asset.root.isInbox);
        this.renderButton();
    }

    renderButton() {
        const isDisabled = !this.#assets.length || !this.chosenTarget;
        this.moveSlot.innerHTML = renderButton(
            this.#assets.length, this.#isSelection, isDisabled
        );
    }

    move() {
        this.emit('cm-art-move', { assets: this.#assets, rootId: this.chosenTarget.id });
    }
}

customElements.define('cm-art-inbox-bar', ArtInboxBar);
