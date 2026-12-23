import TagField from './TagField.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { artTagPool } from '../../../domain/artLibrary/artTagPool.js';
import renderArtTagField, {
    renderQuickTag, renderQuickTagGroup
} from './artTagField.html.js';

const L = localize('art-tag-field');

function clickedRemoveButton(event) {
    return event.composedPath().some(node => node.part?.contains('remove-button'));
}

export default class ArtTagField extends TagField {
    static tagName = 'cm-art-tags';

    static matches(field) {
        return field.type === 'art-tags';
    }

    get tagPool() {
        return artTagPool;
    }

    get tagRelationships() {
        return null;
    }

    get assets() {
        return this.model.selection ?? [];
    }

    get quickTags() {
        return this.querySelector('.quick-tags');
    }

    bind() {
        super.bind();
        this.handleEvents('click', {
            completePartialTag: event => this.completePartialTag(event)
        });
    }

    bindSuggestions() {}

    renderMarkup() {
        return renderArtTagField(this.field.label);
    }

    completePartialTag(event) {
        if (clickedRemoveButton(event)) return;
        this.addTag(event.target.closest('[data-tag]').dataset.tag);
    }

    countOf(text) {
        return this.assets.filter(asset => asset.hasTag(text)).length;
    }

    isOnAll(text) {
        return this.countOf(text) === this.assets.length;
    }

    renderSuggestions() {
        const groups = [];
        for (const { id, tags } of artTagPool.groups) {
            const addable = tags.filter(tag => !this.isOnAll(tag));
            if (!addable.length) continue;
            const chips = addable.map(tag => renderQuickTag(tag, artTagPool.style(tag)));
            groups.push(renderQuickTagGroup(id, chips));
        }
        this.quickTags.innerHTML = groups.join('');
    }

    createTagElement(text) {
        const element = super.createTagElement(text);
        if (this.isOnAll(text)) return element;
        const count = this.countOf(text);
        const total = this.assets.length;
        element.classList.add('partial-tag');
        element.dataset.clickAction = 'completePartialTag';
        element.title = L`On ${count} of ${total} selected images. Click to add to all.`;
        const counter = document.createElement('small');
        counter.textContent = `${count}/${total}`;
        element.append(counter);
        return element;
    }

    addTypedTag(text) {
        super.addTypedTag(artTagPool.normalize(text));
    }

    addTag(text) {
        if (!text || this.isOnAll(text)) return;
        this.editTags([text]);
    }

    editTags(added, removed) {
        for (const tag of added) this.emit('cm-art-tag-add', { tag });
        if (removed) this.emit('cm-art-tag-remove', { tag: removed });
    }
}

registerField(ArtTagField);
