const replacements = new Map([
    ['alchemy', 'standard'],
    ['alchemy-old', 'standard'],
    ['flat/alchemy', 'flat/standard'],
    ['flat/alchemy-old', 'flat/standard'],
    ['standard-rabbit', 'standard'],
    ['standard-top-hat', 'standard'],
    ['standard-cm', 'standard'],
    ['universes-beyond-rabbit', 'universes-beyond'],
    ['universes-beyond-top-hat', 'universes-beyond'],
    ['universes-beyond-cm', 'universes-beyond'],
]);

export const retiredStampIds = [...replacements.keys()];

export function replaceRetiredStamp(id) {
    return replacements.get(id) ?? id;
}
