const TRAIT_GROUPS = [
    { id: 'colors', matches: p => p.groupName === 'color', minimum: 0.5, limit: 6 },
    { id: 'types', matches: p => p.groupName === 'type', minimum: 0.5, limit: 4 },
    { id: 'subtypes', matches: p => p.groupName === 'creature', minimum: 0.3, limit: 5 },
    {
        id: 'tags', matches: p => p.probeSet?.startsWith('openai'),
        minimum: 0.5, limit: 30
    },
    { id: 'quality', matches: p => p.groupName === 'quality', minimum: 0.2, limit: 4 }
];

function traitsOf(group, predictions) {
    return predictions
        .filter(prediction => {
            return prediction.score >= group.minimum && group.matches(prediction);
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, group.limit)
        .map(({ label, score }) => ({ label: String(label), score }));
}

export function groupTraits(predictions) {
    return TRAIT_GROUPS
        .map(group => ({ id: group.id, traits: traitsOf(group, predictions) }))
        .filter(({ traits }) => traits.length > 0);
}
