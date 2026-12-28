export default class StatBoxConverter {
    static match(str, result, { forcedStructure } = {}) {
        const { matchStatBox, matchForcedStatBox } = activeGame.textStructures;
        const match = forcedStructure ? matchForcedStatBox(str) : matchStatBox(str);
        if (!match || !this.accepts(match.groups)) return null;
        return match;
    }

    static accepts() {
        return true;
    }

    static convert(match, options) {
        return new this(match.groups, options).html;
    }

    constructor({ keyword, cost, pt, reminder, rules }, options) {
        this.keyword = keyword;
        this.cost = cost;
        this.pt = pt;
        this.reminder = reminder;
        this.rules = rules;
        this.options = options;
    }

    renderCost() {
        return '';
    }

    get html() {
        const { convertParagraphs } = this.options;
        return (
            `<div class="stat-box">
                <div class="stat-box-frame"><span></span><span></span><span></span></div>
                <auto-fit-text class="stat-box-text" max="16">
                    ${convertParagraphs(`${this.keyword}${this.reminder}`)}
                </auto-fit-text>
                ${this.renderCost()}
                <div class="stat-box-pt">${this.pt}</div>
            </div>
            ${convertParagraphs(this.rules)}`
        );
    }
}
