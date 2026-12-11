import { flushPendingCardEdits } from '../../ui/systems/cardEditingSystem.js';
import * as history from '../../ui/systems/historySystem.js';

const L = localize('reminder-texts-field');
const SLICE_MS = 12;

function nextTask() {
    return new Promise(resolve => { setTimeout(resolve, 0); });
}

function cardFaces(card) {
    return [card.front, card.back].filter(Boolean).flatMap(face => [
        face, ...Object.values(face).filter(value => typeof value?.rulesText === 'string')
    ]);
}

function reminderChanges(project, card, name, oldText, replacement, assistance) {
    const changes = [];
    for (const face of cardFaces(card)) {
        const { rulesText } = face;
        if (!rulesText) continue;
        const text = assistance.rewriteMechanicReminder(
            face, rulesText, name, oldText, replacement, project
        );
        if (text === rulesText) continue;
        changes.push({
            card, model: face, oldValues: { rulesText }, newValues: { rulesText: text }
        });
    }
    return changes;
}

async function collectChanges(project, name, oldText, replacement, assistance, reporter) {
    const cards = project.cards;
    reporter?.setStatus(L`Scanning cards…`);
    reporter?.setMax(cards.length * 2);
    const changes = [];
    let deadline = performance.now() + SLICE_MS;
    for (const card of cards) {
        reporter?.setOperation(card.name ?? '');
        changes.push(
            ...reminderChanges(project, card, name, oldText, replacement, assistance)
        );
        reporter?.increment();
        if (performance.now() < deadline) continue;
        await nextTask();
        if (window.activeProject !== project) return null;
        deadline = performance.now() + SLICE_MS;
    }
    return changes;
}

export async function rewriteMechanicReminders(
    project, name, oldText, replacement, reporter
) {
    await flushPendingCardEdits();
    if (window.activeProject !== project) return false;
    const assistance = window.activeGame?.oracleAssistance;
    if (!assistance?.rewriteMechanicReminder) return false;
    const changes = await collectChanges(
        project, name, oldText, replacement, assistance, reporter
    );
    if (!changes) return false;
    if (!changes.length) return true;
    const affectedCards = new Set(changes.map(change => change.card));
    reporter?.setStatus(L`Saving cards…`);
    reporter?.setRemaining(affectedCards.size);
    const event = new CustomEvent('cm-cards-edited', { detail: { changes } });
    return await history.execute(project, event) ?? false;
}
