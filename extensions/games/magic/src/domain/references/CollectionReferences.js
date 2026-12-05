import { getCardModels } from '../cardModels.js';

export default class CollectionReferences {
    constructor({ cardFields = [], projectFields = [] }) {
        this.cardFields = cardFields;
        this.projectFields = projectFields;
    }

    renameValue(value, oldId, newId) {
        return value === oldId ? newId : value;
    }

    renameFields(target, fields, oldId, newId) {
        let renamed = false;
        for (const field of fields) {
            const value = target[field];
            const next = this.renameValue(value, oldId, newId);
            if (next === value) continue;
            target[field] = next;
            changed(target, field);
            renamed = true;
        }
        return renamed;
    }

    renameInCard(card, oldId, newId) {
        const results = getCardModels(card)
            .map(model => this.renameFields(model, this.cardFields, oldId, newId));
        return results.includes(true);
    }

    renameInCards(cards, oldId, newId) {
        return cards.filter(card => this.renameInCard(card, oldId, newId));
    }

    renameInProject(project, oldId, newId) {
        return this.renameFields(project, this.projectFields, oldId, newId);
    }

    async rename(oldId, newId) {
        const project = window.activeProject;
        if (!project) return;
        const renamedCards = this.renameInCards(project.cards, oldId, newId);
        for (const card of renamedCards) await card.save();
        const editor = window.activeEditorCard;
        if (editor) this.renameInCard(editor, oldId, newId);
        if (this.renameInProject(project, oldId, newId)) await project.save();
    }
}
