const L = localize('import-mse');

export default class BaseCardImporter {
    static expectedStylesheet = '';
    static expectedVersion = '';

    constructor(mseCard, cmCard, mseSet, adapter) {
        this.mseCard = mseCard;
        this.mseSet = mseSet;
        this.cmCard = cmCard;
        this.adapter = adapter;
    }

    finalizeFace(face) {
        activeGame.ColorIdentity.normalizeColorOverride(face);
        activeGame.addComputedProps(face);
    }

    static checkStylesheet(stylesheetVersion) {
        if (stylesheetVersion === this.expectedVersion) return;
        return (
            L`Using ${this.expectedStylesheet} importer for
            untested version "${stylesheetVersion}"`
        );
    }

    static match(mseCard, mseSet) {
        const stylesheet = mseCard.stylesheet || mseSet.stylesheet;
        const version = mseCard.stylesheet_version || mseSet.stylesheet_version;
        if (stylesheet !== this.expectedStylesheet) return false;
        const warning = this.checkStylesheet(version);
        if (warning) log('import').warn(warning);
        return true;
    }

    /**
     * @abstract
     * @returns {string}
     */
    get template() {
        throw new Error('Not implemented');
    }

    /**
     * @desc Returns styling data for the card.
     * @returns {object}
     */
    get stylingData() {
        const stylesheet = this.mseCard.stylesheet || this.mseSet.stylesheet;
        return this.mseCard.has_styling === 'false'
            ? this.mseSet.styling?.[`magic-${stylesheet}`]
            : this.mseCard.styling_data;
    }

    /**
     * @abstract
     * @param mseCard
     * @param cmCard
     */
    import(mseCard, cmCard) {
        throw new Error('Not implemented');
    }
}
