function isAbilityWord(label) {
    return activeGame.oracleAssistance.isAbilityWord(label, window.activeProject);
}

export const AbilityWordConverter = {
    match(line) {
        return activeGame.textStructures.matchAbilityWord(line, isAbilityWord);
    },
    convert(match) {
        return `<i>${match[1]}</i> — ${match[2]}`;
    }
};
