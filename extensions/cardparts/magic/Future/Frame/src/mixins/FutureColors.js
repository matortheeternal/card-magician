const FutureColorsMixin = {
    async resolveFutureColors() {
        const style = {
            '--title-color': this.titleTone,
            '--text-color': this.textTone,
            '--footer-color': this.footerTone,
            '--generic-button': `url("${this.genericButtonUrl}")`,
        };
        return { id: 'future-colors', style };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveFutureColors',
    mixin: FutureColorsMixin
};
