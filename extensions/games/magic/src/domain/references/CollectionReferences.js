import { getCardModels } from '../cardModels.js';

export default class CollectionReferences {
    constructor({ cardFields = [], projectFields = [] }) {
        this.cardFields = cardFields;
        this.projectFields = projectFields;
    }

    renameValue(value, oldId, newId) {
        return value === oldId ? newId : value;
    }

    renamedValue(value, renames) {
        let renamed = value;
        for (const [oldId, newId] of renames)
            renamed = this.renameValue(renamed, oldId, newId);
        return renamed;
    }

    renameFields(target, fields, renames) {
        let renamed = false;
        for (const field of fields) {
            const value = target[field];
            const next = this.renamedValue(value, renames);
            if (next === value) continue;
            target[field] = next;
            changed(target, field);
            renamed = true;
        }
        return renamed;
    }

    renameInCard(card, renames) {
        const results = getCardModels(card)
            .map(model => this.renameFields(model, this.cardFields, renames));
        return results.includes(true);
    }

    renameInCards(cards, renames) {
        return cards.filter(card => this.renameInCard(card, renames));
    }

    renameInProject(project, renames) {
        return this.renameFields(project, this.projectFields, renames);
    }

    async rename(oldId, newId) {
        const project = window.activeProject;
        if (!project) return;
        const renames = [[oldId, newId]];
        for (const card of this.renameInCards(project.cards, renames)) await card.save();
        if (window.activeEditorCard) this.renameInCard(window.activeEditorCard, renames);
        if (this.renameInProject(project, renames)) await project.save();
    }
}
