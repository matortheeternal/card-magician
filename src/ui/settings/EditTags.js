import CardMagicianSettings from './CardMagicianSettings.js';
import '../components/editTag/TagStyleBoard.js';
import {
    findOrCreateTag, findTag, getTags, hideTag, setTagStyle, tagStyle
} from '../../domain/game/tagManager.js';
import { projectTagNames } from '../../domain/game/projectTagNames.js';
import { registerSettings } from './settingsRegistry.js';

const L = localize('settings');

export default class EditTags extends CardMagicianSettings {
    static id = 'cm-edit-tags';
    static parentId = 'cm-application-settings';
    static label = L`Tags`;
    static groupWeight = 170;

    static search(query) {
        const field = { label: L`Tag styles` };
        return this.fieldMatches(field, query) ? [field] : [];
    }

    get board() {
        return this.querySelector('cm-tag-style-board');
    }

    get projectOnlyToggle() {
        return this.querySelector('ltc-checkbox');
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    get noContentHeading() {
        return this.noContentPrompt.querySelector('h2');
    }

    bind() {
        this.handleEvents('click', { addTag: () => this.addTag() });
        this.on('change', event => {
            if (this.projectOnlyToggle.contains(event.target)) this.refreshTags();
        });
        this.on('move-tag', event => this.moveTag(event.detail));
        this.on('remove-tag', event => this.removeTag(event.detail));
    }

    visibleTagNames() {
        const names = projectTagNames();
        const catalog = this.projectOnlyToggle.checked ? [] : getTags();
        for (const { text } of catalog) names.add(text);
        return [...names].filter(text => !findTag(text)?.hidden);
    }

    refreshTags() {
        const tags = this.visibleTagNames()
            .map(text => ({ text, style: tagStyle(text) }))
            .sort((a, b) => a.text.localeCompare(b.text));
        this.board.tags = tags;
        this.board.hidden = !tags.length;
        this.noContentPrompt.hidden = tags.length > 0;
        this.noContentHeading.textContent = this.noContentMessage;
    }

    get noContentMessage() {
        return this.projectOnlyToggle.checked
            ? L`No tags are in use in this project.`
            : L`No tags have been added.`;
    }

    render() {
        const filterState = window.activeProject ? 'checked' : 'disabled';
        this.innerHTML = `
            <div class="header">
                <p class="text-muted">
                    ${L`Drag tags between styles or select a tag and choose a style.`}
                </p>
                <ltc-button data-click-action="addTag" color="primary">
                    <ltc-icon data-slot="prefix" name="plus-lg"></ltc-icon>
                    ${L`Add Tag`}
                </ltc-button>
            </div>
            <ltc-checkbox variant="switch" ${filterState}>
                ${L`Used in this project`}
            </ltc-checkbox>
            <cm-tag-style-board></cm-tag-style-board>
            <div class="no-content-prompt" hidden><h2></h2></div>`;
        this.refreshTags();
    }

    async addTag() {
        const text = (await dialog.prompt(L`Enter tag name`))?.trim();
        if (!text) return;
        if (getTags().some(tag => tag.text === text)) {
            await dialog.alert(L`Tag ${text} already exists.`);
            return;
        }
        findOrCreateTag(text);
        this.projectOnlyToggle.checked = false;
        this.refreshTags();
    }

    moveTag({ text, style }) {
        setTagStyle(text, style);
        this.refreshTags();
    }

    async removeTag(text) {
        if (!await dialog.confirm(L`Remove tag ${text} from the tag catalog?`)) return;
        hideTag(text);
        this.refreshTags();
    }
}

registerSettings(EditTags);
