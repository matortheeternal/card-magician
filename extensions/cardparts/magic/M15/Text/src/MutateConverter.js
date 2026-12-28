const FIRST_PARAGRAPH_PATTERN = /^([^\n]+)(?:\n+([\s\S]*))?$/;

export const MutateConverter = {
    match(str) {
        return str.match(FIRST_PARAGRAPH_PATTERN);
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
