import subcardCard from './subcardCard.js';
import coloredAsset from '../../Color/src/coloredAsset.js';
import ART_SIZES from './artSizes.js';

const defaultColoredOptions = {
    ext: '.jpg',
    hybridMode: 'hybrid',
    hasLandTemplates: false
};

const reverseByDefault = ['wr', 'wg', 'ug'];

function stackBackgrounds(backgrounds) {
    let zIndex = 0;
    for (const { style } of backgrounds)
        style.zIndex ||= zIndex++;
    return backgrounds;
}

function xor(x, y) {
    return (x && !y) || (!x && y);
}

export default class CardFrame {
    static with(...mixins) {
        class Mixed extends this {}

        for (const { mixin } of mixins) {
            Object.defineProperties(
                Mixed.prototype,
                Object.getOwnPropertyDescriptors(mixin)
            );
        }

        Mixed.prototype.mixins = [...(this.prototype.mixins ?? []), ...mixins];
        return Mixed;
    }

    constructor(card, module) {
        this.card = card;
        this.ctx = module;
    }

    forSubcard(subcard) {
        return new this.constructor(subcardCard(subcard, this.card), this.ctx);
    }

    get artSizes() {
        return ART_SIZES;
    }

    get defaultArtSize() {
        return 'standard';
    }

    get artSize() {
        if (Object.hasOwn(this.artSizes, this.card.artSize)) return this.card.artSize;
        return this.defaultArtSize;
    }

    get artSizeSettings() {
        return this.artSizes[this.artSize];
    }

    get artDimensions() {
        const { width, height } = this.artSizeSettings;
        return { width, height };
    }

    get isExpanded() {
        return Boolean(this.artSizeSettings.expanded);
    }

    get isClearTops() {
        return Boolean(this.artSizeSettings.clearTops);
    }

    get isLand() {
        return this.card.isLand?.() || this.card?.colorIdentity?.isLand();
    }

    get isArtifact() {
        return this.card.isArtifact?.() || this.card?.colorIdentity?.isArtifact();
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    resolveMixinsGroup(group) {
        return this.mixins.filter(m => m.group === group);
    }

    beforeBuild() {}

    async buildBackgrounds(group, card) {
        this.beforeBuild();
        const backgrounds = [];
        for (const mixin of (this.resolveMixinsGroup(group) || [])) {
            const resolve = this[mixin.resolve];
            if (typeof resolve !== 'function')
                throw new Error(`Missing resolver ${mixin.resolve}`);
            const result = await resolve.call(this, card);
            const bgs = Array.isArray(result) ? result : [result];
            backgrounds.push(...bgs);
        }
        return stackBackgrounds(backgrounds.filter(Boolean));
    }

    async background(id, image, zIndex) {
        const imageUrl = typeof image === 'string' ? image : await image.publish();
        const backgroundImage = `url('${imageUrl}')`;
        const style = { backgroundImage, zIndex };
        return { id, style };
    }

    get frameExt() {
        return '.webp';
    }

    resolveColorKey(folder, key, options) {
        const isLand = this.isLand && options.hasLandTemplates;
        const landSuffix = isLand ? 'l' : '';
        const colorKey = key === 'a' && isLand ? 'c' : key;
        const pathFor = assetKey => `${folder}/${assetKey}${landSuffix}${options.ext}`;
        return coloredAsset(this.ctx, colorKey, pathFor);
    }

    getHybridOrder(card, c1, c2) {
        const order = [c1, c2];
        const reverseOverride = Boolean(card.hybridStyle?.includes('reverse'));
        if (xor(reverseByDefault.includes(c1 + c2), reverseOverride))
            return order.reverse();
        return order;
    }

    getHybridColor(card, options) {
        if (!card.colorIdentity.isHybrid()) return null;
        if (options.hybridMode === 'colorless') return 'c';
        if (options.hybridMode === 'multicolor') return 'm';
        if (options.hybridMode === 'first') return card.colorIdentity.colors[0].char;
        return null;
    }

    get isVerticalHybrid() {
        return Boolean(this.card.hybridStyle?.includes('vertical'));
    }

    get colorSplitMaskUrl() {
        return null;
    }

    getColorSplitMask(options) {
        if (this.isVerticalHybrid) return null;
        return options.colorSplitMask === undefined
            ? this.colorSplitMaskUrl
            : options.colorSplitMask;
    }

    // TODO: hybrid frame texture blends more narrowly in print (45-57%), maybe crowns too
    blendColorPair(first, second, options) {
        const splitMask = this.getColorSplitMask(options);
        if (splitMask) return this.ctx.maskedBlend(first, second, splitMask);
        const blendCoords = options.blendCoords || (
            this.isVerticalHybrid ? [0, 0.4, 0, 0.6] : [0.4, 0, 0.6, 0]
        );
        return this.ctx.linearBlend(first, second, ...blendCoords);
    }

    resolveHybridColored(folder, card, options) {
        const color = this.getHybridColor(card, options);
        if (color) return this.resolveColorKey(folder, color, options);
        const colors = card.colorIdentity.colors;
        const [c1, c2] = this.getHybridOrder(card, colors[0].char, colors[1].char);
        return this.blendColorPair(
            this.resolveColorKey(folder, c1, options),
            this.resolveColorKey(folder, c2, options),
            options
        );
    }

    addsAnyColor(card) {
        return Boolean(card.colorIdentity?.hasAnyColorSource?.());
    }

    isTwoColor(card) {
        return card.colorIdentity?.colors?.length === 2 && !this.addsAnyColor(card);
    }

    get isWithoutColor() {
        return !this.card.colorIdentity?.colors?.length && !this.addsAnyColor(this.card);
    }

    resolveColored(folder, card, options = {}) {
        options = {...defaultColoredOptions, ...options};
        return this.isTwoColor(card)
            ? this.resolveHybridColored(folder, card, options)
            : this.resolveColorKey(folder, card.getCardColorKey(), options);
    }

    applyMaskedBlends(base, ...blendMasks) {
        let img = base;
        for (const [base, mask] of blendMasks.filter(Boolean))
            img = this.ctx.maskedBlend(img, base, mask);
        return img;
    }

    get useLandHybridBlend() {
        return Boolean(this.blendMaskFolder)
            && this.isLand
            && this.card.hybridBlendStyle !== 'hybrid'
            && this.isTwoColor(this.card);
    }

    get hybridBlendKey() {
        return (this.card.hybridBlendStyle === 'gold') ? 'm' : 'c';
    }

    getLandBlendKey() {
        return this.hybridBlendKey;
    }

    get landBlendMaskUrl() {
        return this.hybridBlendMaskUrl;
    }

    get useMulticolorBlend() {
        return Boolean(this.blendMaskFolder)
            && this.card.colorIdentity?.isMulticolor()
            && !this.isLand;
    }

    get multicolorBlendMaskUrl() {
        return `${this.blendMaskFolder}/blend_multicolor.webp`;
    }

    get useHybridBlend() {
        return Boolean(this.blendMaskFolder)
            && this.card.hybridBlendStyle !== 'hybrid'
            && this.card.colorIdentity?.isHybrid();
    }

    get hybridBlendMaskUrl() {
        return `${this.blendMaskFolder}/blend_hybrid.webp`;
    }

    get useArtifactBlend() {
        return Boolean(this.blendMaskFolder) && this.isArtifact && !this.isLand;
    }

    get artifactBlendMaskUrl() {
        return `${this.blendMaskFolder}/blend_artifact.webp`;
    }

    coloredBlend(folder, card, options = {}) {
        options = {...defaultColoredOptions, ...options};
        const base = this.resolveColored(folder, card, options);
        this.blendMaskFolder = options.blendMaskFolder;
        return this.applyMaskedBlends(
            base,
            this.useLandHybridBlend && [
                `${folder}/${this.getLandBlendKey(options)}${options.ext}`,
                this.landBlendMaskUrl
            ],
            this.useMulticolorBlend && [
                `${folder}/m${options.ext}`,
                this.multicolorBlendMaskUrl
            ],
            this.useHybridBlend && [
                `${folder}/${this.hybridBlendKey}${options.ext}`,
                this.hybridBlendMaskUrl
            ],
            this.useArtifactBlend && [
                `${folder}/a${options.ext}`,
                this.artifactBlendMaskUrl
            ]
        );
    }

    topElementBlend(element, folder, card, options) {
        const { clearSubfolder = 'standard' } = options;
        if (this.isClearTops)
            return this.resolveAssetPath(`element/${element}/${clearSubfolder}/x.webp`);
        return this.coloredBlend(folder, card, options);
    }

    applyMasks(base, masks) {
        let img = base;
        for (const mask of masks.filter(Boolean))
            img = this.ctx.maskImage(img, mask);
        return img;
    }
}
