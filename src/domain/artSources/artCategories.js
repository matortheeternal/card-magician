const WITHHELD_CATEGORIES = ['photos', 'notArt', 'social', 'mature', 'flagged'];

export const FILTERABLE_CATEGORIES = ['canon', 'concept', 'branded'];

export function excludedCategories(hiddenCategories) {
    return [...WITHHELD_CATEGORIES, ...hiddenCategories];
}
