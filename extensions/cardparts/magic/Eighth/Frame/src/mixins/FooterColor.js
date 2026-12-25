const FooterColorMixin = {
    get leftColorKey() {
        const { colorIdentity } = this.card;
        if (!colorIdentity.isHybrid()) return this.card.getCardColorKey();
        const [first, second] = colorIdentity.colors;
        return this.getHybridOrder(this.card, first.char, second.char)[0];
    },

    get hasLightFooter() {
        if (this.isLand) return true;
        return !this.isArtifact && this.leftColorKey === 'b';
    },

    async resolveFooterColor() {
        const style = { '--footer-color': this.hasLightFooter ? 'white' : 'black' };
        return { id: 'footer-color', style };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveFooterColor',
    mixin: FooterColorMixin
};
