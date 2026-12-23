const L = localize('art-discover-filters');

const CATEGORY_LABELS = {
    canon: () => L`Canon card art`,
    concept: () => L`Concept sheets`,
    branded: () => L`Branded images`
};

export function artCategoryLabel(id) {
    return CATEGORY_LABELS[id]();
}
