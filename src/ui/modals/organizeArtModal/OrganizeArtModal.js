import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import OrganizeOperation
    from '../../../domain/artLibrary/operations/OrganizeOperation.js';
import {
    DEFAULT_ORGANIZE_PATTERN, ORGANIZE_TOKENS
} from '../../../domain/artLibrary/operations/organizePattern.js';
import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';

const L = localize('organize-art-modal');
const PREVIEW_LIMIT = 200;
const PREVIEW_DELAY = 150;

function tokenList() {
    return ORGANIZE_TOKENS.map(token => `{${token}}`).join(' ');
}

function createMove({ asset, to }) {
    const item = document.createElement('li');
    const from = document.createElement('span');
    from.className = 'text-muted';
    from.textContent = asset.location;
    const target = document.createElement('span');
    target.textContent = `${asset.root.name}/${to}`;
    item.append(from, ' → ', target);
    return item;
}

function summaryText(operation) {
    const moving = operation.items.length;
    const lines = [moving
        ? L`${imageCountLabel(moving)} will move.`
        : L`Every image is already in place.`];
    const inPlace = imageCountLabel(operation.skipped.length);
    if (moving && operation.skipped.length) lines.push(L`Leaving ${inPlace} in place.`);
    return lines.join(' ');
}

export default class OrganizeArtModal extends Modal {
    static id = 'cm-organize-art-modal';
    capturesHotkeys = true;
    #draft = {};

    get model() { return this.#draft; }
    get summary() { return this.querySelector('.organize-summary'); }
    get moveList() { return this.querySelector('.organize-moves'); }
    get organizeButton() { return this.querySelector('[data-click-action="organize"]'); }

    get fields() {
        return [{ id: 'pattern', label: L`Folder and file name pattern` }];
    }

    get pattern() {
        return this.#draft.pattern.trim() || DEFAULT_ORGANIZE_PATTERN;
    }

    get onClickHandlers() {
        return { ...super.onClickHandlers, organize: () => this.confirm() };
    }

    connectedCallback() {
        const label = L`Organize ${this.data.root.name}`;
        this.title = escapeHTML(label);
        this.#draft = { pattern: this.data.pattern ?? DEFAULT_ORGANIZE_PATTERN };
        super.connectedCallback();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', label);
        this.updatePreview();
    }

    bind() {
        super.bind();
        const update = (() => this.updatePreview()).debounce(PREVIEW_DELAY);
        this.on('cm-field-changed', update);
    }

    plan() {
        return new OrganizeOperation(artLibrary, this.pattern).plan(this.data.assets);
    }

    updatePreview() {
        const operation = this.plan();
        const { items } = operation;
        this.summary.textContent = summaryText(operation);
        const moves = items.slice(0, PREVIEW_LIMIT).map(createMove);
        if (items.length > PREVIEW_LIMIT) {
            const more = document.createElement('li');
            more.className = 'text-muted';
            more.textContent = L`And ${items.length - PREVIEW_LIMIT} more.`;
            moves.push(more);
        }
        this.moveList.replaceChildren(...moves);
        this.moveList.hidden = !moves.length;
        this.organizeButton.disabled = !items.length;
    }

    confirm() {
        const operation = this.plan();
        this.close();
        this.data.onConfirm({ pattern: this.pattern, operation });
    }

    renderBody() {
        const help = L`Use / between folders. Available values: ${tokenList()}`;
        return `
            <form-field field-id="pattern"></form-field>
            <p class="text-muted"><small>${help}</small></p>
            <p class="organize-summary"></p>
            <ol class="organize-moves"></ol>`;
    }

    renderActions() {
        return `
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>
            <ltc-button data-click-action="organize" color="primary">
                ${L`Organize`}
            </ltc-button>`;
    }
}

registerModal(OrganizeArtModal);
