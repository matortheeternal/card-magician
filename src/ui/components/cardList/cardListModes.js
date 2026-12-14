import {
    matchSkeletonSlots
} from '../../../domain/projects/skeleton/matchSkeletonSlots.js';
import { createSkeletonSlot } from '../../../domain/projects/skeleton/SetSkeleton.js';
import { AUTO_TEMPLATE } from '../../../domain/template/autoTemplate.js';

const L = localize('card-list');

export const CARD_LIST_MODES = ['cards', 'combined', 'skeleton'];

const MODE_META = {
    cards: {
        label: () => L`Cards`,
        icon: 'collection',
        addRowLabel: () => L`Click to add a card or press Ctrl+Enter`,
        banner: null
    },
    combined: {
        label: () => L`Combined`,
        icon: 'circle-half',
        addRowLabel: () => L`Click to add a card or press Ctrl+Enter`,
        banner: null
    },
    skeleton: {
        label: () => L`Skeleton`,
        icon: 'list',
        addRowLabel: () => L`Click to add a skeleton slot or press Ctrl+Enter`,
        banner: () => L`Skeleton mode — edits update this project's skeleton`
            + L` and won't create cards.`
    }
};

export function initialModeForProject(project) {
    return !project.cards?.length && project.skeleton?.slots?.length
        ? 'combined'
        : 'cards';
}

export function nextCardListMode(mode) {
    const index = CARD_LIST_MODES.indexOf(mode);
    return CARD_LIST_MODES[(index + 1) % CARD_LIST_MODES.length];
}

export function getModeMeta(mode) {
    return MODE_META[mode] ?? MODE_META.cards;
}

export function getModeTooltip(mode) {
    const current = getModeMeta(mode).label();
    const next = getModeMeta(nextCardListMode(mode)).label();
    return L`View mode: ${current} (click for ${next})`;
}

export function applyModeChrome(cardList, mode) {
    const meta = getModeMeta(mode);
    for (const button of cardList.modeButtons) {
        const isActive = button.dataset.mode === mode;
        button.variant = isActive ? 'primary' : 'default';
        button.setAttribute('aria-pressed', String(isActive));
    }
    const bannerText = meta.banner?.() ?? '';
    cardList.modeBanner.textContent = bannerText;
    cardList.modeBanner.hidden = !bannerText;
    const addLabel = meta.addRowLabel();
    cardList.listView.setAttribute('add-row-label', addLabel);
    const addRow = cardList.listView.querySelector('.add-row');
    if (addRow) addRow.textContent = addLabel;
}

export function getRowsForMode(mode, project) {
    const cards = project?.cards || [];
    const slots = project?.skeleton?.slots || [];
    const totalCards = cards.length;
    const totalSlots = slots.length;
    if (mode === 'skeleton')
        return { rows: [...slots], totalCards, remainingSlots: totalSlots, totalSlots };
    if (mode === 'combined') {
        const unmatched = matchSkeletonSlots(cards, slots);
        return {
            rows: [...cards, ...unmatched],
            totalCards,
            remainingSlots: unmatched.length,
            totalSlots
        };
    }
    return { rows: [...cards], totalCards, remainingSlots: 0, totalSlots };
}

export function formatModeCounts(mode, counts) {
    if (mode === 'skeleton')
        return L`${counts.totalSlots} skeleton slots`;
    if (mode === 'combined') {
        return L`${counts.totalCards} cards`
            + ` · ${L`${counts.remainingSlots} slots remaining`}`;
    }
    return L`${counts.totalCards} cards`;
}

export function formatListStatus({
    mode, counts, visibleCount, filterValue, sortStr, pending, filterWaiting
}) {
    const filterStr = filterValue ? `Showing ${visibleCount} / ` : '';
    const totalCardsStr = formatModeCounts(mode, counts);
    const primaryStatus = [filterStr, totalCardsStr, sortStr].join('');
    if (!pending) return primaryStatus;
    const indexStatus = filterWaiting
        ? L`Waiting for keyword indexing…`
        : L`Indexing card keywords…`;
    return `${filterWaiting ? totalCardsStr : primaryStatus} · ${indexStatus}`;
}

export function buildDeleteEvent(mode, selected) {
    if (mode === 'skeleton') {
        const slots = selected.filter(card => card.isSkeletonSlot);
        if (!slots.length) return null;
        return new CustomEvent('cm-skeleton-slots-deleted', { detail: { slots } });
    }
    const cards = selected.filter(card => !card.isSkeletonSlot);
    if (!cards.length) return null;
    return new CustomEvent('cm-cards-deleted', { detail: { cards } });
}

export function buildCreateEvent(mode, items) {
    if (!items.length) return null;
    if (mode === 'skeleton') {
        const slots = items.map(card => (
            card.isSkeletonSlot ? card : createSkeletonSlot(activeGame.Card, card)
        ));
        return new CustomEvent('cm-skeleton-slots-created', { detail: { slots } });
    }
    return new CustomEvent('cm-cards-created', { detail: { cards: items } });
}

export function createNewItemForMode(mode) {
    if (mode === 'skeleton') return createSkeletonSlot(activeGame.Card);
    const card = new activeGame.Card();
    card.front ??= {};
    card.front.template ??= AUTO_TEMPLATE;
    return card;
}
