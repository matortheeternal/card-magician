import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../Frame/src/mixins/SnowTrim.js';
import NyxTrim from '../../Frame/src/mixins/NyxTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import PT from '../../Frame/src/mixins/PT.js';

const BATTLE_ART_SIZES = {
    fullart:    { width: 467, height: 345 },
    borderless: { width: 482, height: 375, expanded: true },
    boxed:      { width: 422, height: 162, showTexture: true },
    spillover:  { width: 467, height: 210, showTexture: true },
};

const TextureMixin = {
    async resolveTexture(card) {
        if (!this.showTexture) return null;
        const image = this.coloredBlend(this.textureFolder, card, {
            ext: '.png',
            blendMaskFolder: this.textureBlendMaskFolder
        });
        return this.background('texture', image);
    },

    async resolveLandTexture() {
        if (!this.showTexture || !this.isLand) return null;
        return this.background('land-texture', `${this.textureFolder}/l.png`);
    }
};

const BorderFooterMixin = {
    async resolveBorderFooter() {
        return this.background(
            'border-footer',
            this.resolveBattleAssetPath('element/border_footer.png')
        );
    }
};

const NamebarMixin = {
    async resolveNamebar(card) {
        const base = this.coloredBlend(this.namebarFolder, card, {
            ext: '.png',
            blendMaskFolder: this.namebarBlendMaskFolder
        });
        const image = this.card.hasFaceSymbol?.()
            ? this.ctx.maskImage(
                base,
                this.resolveBattleAssetPath('mask/namebar/left_symbol.png')
            )
            : base;
        return this.background('namebar', image);
    }
};

const NotchMixin = {
    async resolveNotch(card) {
        if (!this.showNotch) return null;
        const image = this.resolveColored(this.notchFolder, card, { ext: '.png' });
        return this.background('notch', image);
    }
};

const UnderlayVehicleTrim = {
    group: 'underlay',
    resolve: 'resolveVehicleTrim',
    mixin: VehicleTrim.mixin
};

const UnderlaySnowTrim = {
    group: 'underlay',
    resolve: 'resolveSnowTrim',
    mixin: SnowTrim.mixin
};

const UnderlayNyxTrim = {
    group: 'underlay',
    resolve: 'resolveNyxTrim',
    mixin: NyxTrim.mixin
};

const TextureEntry = {
    group: 'underlay',
    resolve: 'resolveTexture',
    mixin: TextureMixin
};

const LandTextureEntry = {
    group: 'underlay',
    resolve: 'resolveLandTexture',
    mixin: {}
};

const BorderFooterEntry = {
    group: 'frame',
    resolve: 'resolveBorderFooter',
    mixin: BorderFooterMixin
};

const NamebarEntry = {
    group: 'frame',
    resolve: 'resolveNamebar',
    mixin: NamebarMixin
};

const NotchEntry = {
    group: 'frame',
    resolve: 'resolveNotch',
    mixin: NotchMixin
};

export default class BattleFrame extends CardFrame.with(
    TextureEntry,
    LandTextureEntry,
    TrimMasks,
    UnderlayVehicleTrim,
    UnderlaySnowTrim,
    UnderlayNyxTrim,
    Border,
    BorderFooterEntry,
    Frame,
    NamebarEntry,
    NotchEntry,
    PT,
) {
    static matches() {
        return true;
    }

    get artSizes() {
        return BATTLE_ART_SIZES;
    }

    get artSize() {
        if (Object.hasOwn(BATTLE_ART_SIZES, this.card.artSize))
            return this.card.artSize;
        return 'fullart';
    }

    get showTexture() {
        return Boolean(this.artSizeSettings.showTexture);
    }

    get isBorderless() {
        return this.artSize === 'borderless';
    }

    get isBeyond() {
        return this.card.ubStyle === 'standard';
    }

    get styleSubfolder() {
        return this.isBeyond ? 'beyond' : 'standard';
    }

    get showNotch() {
        return Boolean(
            this.card.showNotchPT
            || (this.card.isFrontDFC?.() && this.card.isTransform?.())
        );
    }

    resolveBattleAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameExt() {
        return '.png';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameFolder() {
        return this.resolveBattleAssetPath(`frame/${this.styleSubfolder}`);
    }

    get frameMaskFolder() {
        return this.resolveBattleAssetPath('mask/frame');
    }

    get frameMaskFilename() {
        return 'frame.png';
    }

    get frameBlendMaskFolder() {
        return this.resolveBattleAssetPath('mask/frame');
    }

    get namebarFolder() {
        return this.resolveBattleAssetPath(`namebar/${this.styleSubfolder}`);
    }

    get namebarBlendMaskFolder() {
        return this.resolveBattleAssetPath('mask/namebar');
    }

    get notchFolder() {
        return this.resolveBattleAssetPath(`notch/${this.styleSubfolder}`);
    }

    get textureFolder() {
        return this.resolveBattleAssetPath(`texture/${this.styleSubfolder}`);
    }

    get textureBlendMaskFolder() {
        return this.resolveBattleAssetPath('mask/texture');
    }

    get borderMaskUrl() {
        return this.resolveBattleAssetPath('mask/border/base.png');
    }

    async resolveBorder(card) {
        if (this.isBorderless) return null;
        return super.resolveBorder(card);
    }

    get vehicleTrimUrl() {
        return this.resolveBattleAssetPath('element/vehicle.png');
    }

    async resolveVehicleTrim() {
        if (!this.showTexture || !this.showVehicleTrim) return null;
        return this.background('vehicle-trim', this.vehicleTrimUrl);
    }

    get trimMaskUrl() {
        return this.resolveBattleAssetPath('mask/trim/battle.png');
    }

    async resolveSnowTrim(card) {
        if (!this.showTexture) return null;
        return super.resolveSnowTrim(card);
    }

    async resolveNyxTrim(card) {
        if (!this.showTexture) return null;
        return super.resolveNyxTrim(card);
    }
}
