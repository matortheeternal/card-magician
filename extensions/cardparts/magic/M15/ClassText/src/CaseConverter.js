const CASE_PATTERN = /^(?:To solve|Solved)\s*[—–-]/im;
const CASE_SECTION_START = /^(?=(?:To solve|Solved)\s*[—–-])/im;
const DIVIDER = '<div class="class-line"></div>';

function renderSection(html) {
    return `<div class="class-level-content case-section">${html}</div>`;
}

export const CaseConverter = {
    match(str) {
        return CASE_PATTERN.test(str) ? [str] : null;
    },
    convert([text], { convertParagraphs }) {
        const sections = text.split(CASE_SECTION_START)
            .map(section => section.trim())
            .filter(Boolean);
        return sections
            .map(section => renderSection(convertParagraphs(section)))
            .join(DIVIDER);
    }
};
