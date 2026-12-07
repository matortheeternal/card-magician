function isKeyword(label) {
    return activeGame.oracleAssistance.isKeyword(label, window.activeProject);
}

export const AbilityWordConverter = {
    match(line) {
        return activeGame.textStructures.matchAbilityWord(line, isKeyword);
    },
    convert(match) {
        return `<i>${match[1]}</i> — ${match[2]}`;
    }
};
