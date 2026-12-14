export function matchSkeletonSlots(cards, slots, game = window.activeGame) {
    if (!slots?.length) return [];
    if (!cards?.length) return [...slots];
    if (game?.matchSkeletonSlots) return game.matchSkeletonSlots(cards, slots);
    return [...slots];
}
