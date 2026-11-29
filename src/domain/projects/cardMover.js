import CardMoveTarget from './CardMoveTarget.js';

const L = localize('card-mover');
const report = createReporter({ unit: 'CardMover' });

async function rejectMove(message) {
    await dialog.alert(message);
    return [];
}

async function loadTarget(filePath) {
    try {
        return await CardMoveTarget.load(filePath);
    } catch (error) {
        report('loadTarget', error, [filePath]);
        await dialog.alert(L`The project could not be read. ${error.message}`);
        return null;
    }
}

async function tryReceive(target, card) {
    try {
        await target.receive(card);
        return true;
    } catch (error) {
        report('moveCard', error, [card, target.filePath]);
        log('user').error(`Failed to move card ${card.baseName}`, error);
        return false;
    }
}

async function transferCards(cards, target) {
    const moved = [];
    for (const card of cards)
        if (await tryReceive(target, card)) moved.push(card);
    return moved;
}

function findTargetProblem(target) {
    if (target.isActiveProject) return L`The cards are already in this project.`;
    if (target.game !== activeProject.game)
        return L`Cards can only be moved to a project for the same game.`;
    return null;
}

async function moveCardsToTarget(cards, target) {
    const problem = findTargetProblem(target);
    if (problem) return rejectMove(problem);
    const moved = await transferCards(cards, target);
    if (moved.length) await activeGame.config.addRecentMoveTarget(target.recentEntry);
    return moved;
}

export async function moveCardsToProject(cards, filePath) {
    if (!activeProject.filePath)
        return rejectMove(L`You must save the project before moving cards.`);
    const target = await loadTarget(filePath);
    if (!target) return [];
    return moveCardsToTarget(cards, target);
}
