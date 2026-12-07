import { flushPendingCardEdits } from '../../ui/systems/cardEditingSystem.js';
import * as history from '../../ui/systems/historySystem.js';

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

export async function rewriteMechanicReminders(project, name, oldText, replacement) {
    await flushPendingCardEdits();
    if (window.activeProject !== project) return false;
    const assistance = window.activeGame?.oracleAssistance;
    if (!assistance?.rewriteMechanicReminder) return false;
    const changes = project.cards.flatMap(card =>
        reminderChanges(project, card, name, oldText, replacement, assistance));
    if (!changes.length) return true;
    const event = new CustomEvent('cm-cards-edited', { detail: { changes } });
    return await history.execute(project, event) ?? false;
}
