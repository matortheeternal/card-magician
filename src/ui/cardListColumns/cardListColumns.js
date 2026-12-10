import templateColumn from './templateColumn.js';
import { arrangeColumns, getVisibleColumns } from './columnArrangement.js';
import { getColumnLayout } from './columnPreferences.js';
import { resolveColumnId } from '../components/listView/columnId.js';

function withId(column) {
    return { ...column, id: resolveColumnId(column) };
}

export function getCardListColumns(game) {
    return [...game.columns, templateColumn].map(withId);
}

export function getColumnArrangement(game) {
    return arrangeColumns(getCardListColumns(game), getColumnLayout(game.id));
}

export function getVisibleCardListColumns(game) {
    return getVisibleColumns(getColumnArrangement(game));
}
