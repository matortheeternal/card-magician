export const abilityExpr = activeGame.textStructures.abilityWordExpr;

export const AbilityWordConverter = {
    match(str) {
        return activeGame.textStructures.matchAbilityWord(str);
    },
    convert(match, { convertParagraphs }) {
        return (
            convertParagraphs(`<i>${match[1]}</i> — ${match[2]}`)
        );
    }
};
