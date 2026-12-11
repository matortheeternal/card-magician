import HistoryEntry from './HistoryEntry.js';
import { flushPendingCardEdits } from '../cardEditingSystem.js';
import { setActiveEditorCard } from '../../../domain/projects/projectManager.js';
import * as progress from '../progressSystem.js';

function resolveModel(change) {
    if (!change.modelPath) return change.model;
    const model = change.modelPath.reduce((model, part) => model?.[part], change.card);
    if (!model) throw new Error('Cannot replay an edit to a missing card face.');
    return model;
}

function assignValue(model, key, value) {
    if (value === undefined) delete model[key];
    if (value !== undefined) model[key] = structuredClone(value);
    changed(model, key);
}

function assignValues(model, values) {
    for (const [key, value] of Object.entries(values)) assignValue(model, key, value);
}

export default class CardBatchChange extends HistoryEntry {
    static supports(event) {
        return event?.type === 'cm-cards-edited'
            && Array.isArray(event.detail?.changes)
            && event.detail.changes.length > 0;
    }

    constructor(project, event) {
        super();
        this.project = project;
        this.changes = event.detail.changes.map(change => ({
            card: change.card,
            model: change.model ?? change.card,
            modelPath: change.modelPath,
            oldValues: structuredClone(change.oldValues),
            newValues: structuredClone(change.newValues)
        }));
        this.cards = [...new Set(this.changes.map(change => change.card))];
    }

    applyValues(key) {
        const targets = this.changes.map(change => ({
            model: resolveModel(change),
            values: change[key]
        }));
        for (const { model, values } of targets) assignValues(model, values);
    }

    async restoreCards(cards, previousKey, saveError) {
        this.applyValues(previousKey);
        const errors = [saveError];
        for (const card of cards) {
            try {
                await card.save();
            } catch (error) {
                errors.push(error);
            }
        }
        if (errors.length > 1)
            throw new AggregateError(errors, 'Unable to restore all cards after saving.');
        throw saveError;
    }

    async saveCards(previousKey) {
        const attempted = [];
        try {
            for (const card of this.cards) {
                attempted.push(card);
                await card.save();
                progress.increment();
            }
        } catch (error) {
            await this.restoreCards(attempted, previousKey, error);
        }
    }

    async refreshEditor() {
        if (!this.cards.includes(window.selectedProjectCard)) return;
        await setActiveEditorCard(window.selectedProjectCard);
    }

    async change(key, previousKey) {
        if (window.activeProject !== this.project)
            throw new Error('Cannot replay card history in another project.');
        await flushPendingCardEdits();
        this.applyValues(key);
        await this.saveCards(previousKey);
        try {
            await this.refreshEditor();
        } catch (error) {
            log('state').error('Could not refresh editor after a batch edit', error);
        }
        changed(this.project, 'cards');
        return true;
    }

    async replay() {
        return await this.change('newValues', 'oldValues');
    }

    async revert() {
        return await this.change('oldValues', 'newValues');
    }
}
