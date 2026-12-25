import StandardFrame from './StandardFrame.js';
import hasPlainLayout from './hasPlainLayout.js';

function hasArtwork(card) {
    const { colorIdentity } = card;
    if (!colorIdentity || card.isLand?.() || colorIdentity.isLand()) return false;
    if (colorIdentity.isMulticolor()) return false;
    if (!colorIdentity.isColorless()) return true;
    return card.isArtifact?.() || colorIdentity.isArtifact();
}

export default class PlaneshiftedFrame extends StandardFrame {
    static matches(card) {
        return card.frame === 'planeshifted' && hasPlainLayout(card) && hasArtwork(card);
    }

    /* --- FRAME --- */
    get frameId() {
        return 'planeshifted';
    }

    get frameSubfolder() {
        return 'planeshifted';
    }

    get hasRing() {
        return false;
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/standard');
    }

    get useHybridBlend() {
        return false;
    }

    /* --- MIRACLE TRIM --- */
    get miracleSubfolder() {
        return 'planeshifted';
    }

    /* --- PT --- */
    get ptSubfolder() {
        return 'planeshifted';
    }

    getPtPath(card) {
        const options = { ext: '.webp' };
        return this.isArtifact
            ? this.resolveColorKey(this.ptFolder, 'a', options)
            : this.resolveColored(this.ptFolder, card, options);
    }
}
