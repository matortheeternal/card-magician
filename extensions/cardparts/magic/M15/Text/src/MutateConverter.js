export const MutateConverter = {
    match(str) {
        return activeGame.textStructures.matchMutate(str);
    },
    convert(match, { convertParagraphs }) {
        return (
            `<auto-fit-text class="mutate-start" max="16">
                ${convertParagraphs(match[1])}
            </auto-fit-text>
            ${convertParagraphs(match[2])}`
        );
    }
};
