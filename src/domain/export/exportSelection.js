/**
 * Returns the cards an export covers: the cards selected in the card list, or
 * every card when one or none is selected.
 *
 * @returns {Array<CardMagicianCard>}
 */
export function selectedExportCards() {
    const listView = document.querySelector('cm-list-view');
    const selection = listView.selection;
    return window.activeProject.cards.filter(card => {
        return selection.length === 1 || selection.some(row => {
            return row.original === card;
        });
    });
}
