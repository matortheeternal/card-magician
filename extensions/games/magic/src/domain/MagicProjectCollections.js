import CustomWatermarks from './watermarks/CustomWatermarks.js';
import CustomManaSymbols from './symbols/custom/CustomManaSymbols.js';
import loadDataUrl from './symbols/art/loadDataUrl.js';
import CardStamps from './stamps/CardStamps.js';
import BorderColors from './borders/BorderColors.js';
import stampKinds from './stamps/stampKinds.js';
import { collectionReferences } from './references/referenceRegistry.js';
import { updateCustomRowTones } from '../ui/listView/cardRowTone.js';

const DEFAULT_CUSTOM_COLOR = '#e07b39';
const DEFAULT_RECOLOR_BASE = 'w';

export default class MagicProjectCollections {
    #project = null;

    constructor(game) {
        this.game = game;
        this.loadFaceSymbols();
        this.loadCustomColors();
        this.loadCustomManaSymbols();
        this.loadStamps();
        this.loadWatermarks();
        this.loadBorderColors();
    }

    loadFaceSymbols() {
        this.game.faceSymbolManager = this.game.manageProjectCollection({
            name: 'faceSymbols',
            matches: (faceSymbol, name) => faceSymbol.name === name,
            next: tryCount => `Custom Face Symbol`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name }),
            onRename: this.referenceRenamer('faceSymbols')
        });
    }

    loadCustomColors() {
        this.game.customColorManager = this.game.manageProjectCollection({
            name: 'colors',
            matches: (color, name) => color.name === name,
            next: tryCount => `Custom Color`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({
                name, enabled: true, symbol: '',
                color: DEFAULT_CUSTOM_COLOR, recolorBase: DEFAULT_RECOLOR_BASE
            })
        });
    }

    loadCustomManaSymbols() {
        const manager = this.game.manageProjectCollection({
            name: 'manaSymbols',
            matches: (manaSymbol, name) => manaSymbol.name === name,
            create: name => ({ name }),
            onRename: this.referenceRenamer('manaSymbols')
        });
        this.game.customManaSymbolManager = manager;
        this.game.customManaSymbols = new CustomManaSymbols(
            this.game.ManaScribe.symbolRegistry,
            { colors: this.game.customColorManager, symbols: manager },
            path => loadDataUrl('/' + this.game.resolveAsset(path))
        );
    }

    loadStamps() {
        const manager = this.game.manageProjectCollection({
            name: 'stamps',
            matches: (stamp, name) => stamp.name === name,
            next: tryCount => `Custom Stamp`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, mask: 'oval', backing: 'round' }),
            reservedNames: () => stampKinds.map(kind => kind.id),
            onRename: this.referenceRenamer('stamps')
        });
        this.game.customStampManager = manager;
        this.game.stamps = new CardStamps(
            manager, path => '/' + this.game.resolveAsset(path)
        );
    }

    loadWatermarks() {
        const manager = this.game.manageProjectCollection({
            name: 'watermarks',
            matches: (watermark, name) => watermark.name === name,
            next: tryCount => `Custom Watermark`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, keepColors: false }),
            onRename: this.referenceRenamer('watermarks')
        });
        this.game.customWatermarkManager = manager;
        this.game.watermarks = new CustomWatermarks(manager);
    }

    loadBorderColors() {
        const manager = this.game.manageProjectCollection({
            name: 'borderColors',
            matches: (borderColor, name) => borderColor.name === name,
            next: tryCount => `Custom Border Color`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, color: '#000000' }),
            reservedNames: () => this.game.borderColors.reservedIds,
            onRename: this.referenceRenamer('borderColors')
        });
        this.game.customBorderColorManager = manager;
        this.game.borderColors = new BorderColors(manager);
    }

    get managers() {
        return [
            this.game.faceSymbolManager, this.game.customColorManager,
            this.game.customManaSymbolManager,
            this.game.customStampManager, this.game.customWatermarkManager,
            this.game.customBorderColorManager
        ];
    }

    referenceRenamer(collectionName) {
        return async (oldId, newId) => {
            await collectionReferences[collectionName].rename(oldId, newId);
            await this.refresh();
        };
    }

    async use(project) {
        if (this.#project === project) return;
        this.#project = project;
        for (const manager of this.managers) await manager.bind(project);
        await this.refresh();
    }

    async save() {
        for (const manager of this.managers) await manager.write(true);
    }

    async refresh() {
        await this.game.customManaSymbols.refresh().catch(error => {
            log('custom-mana-symbols').warn('Failed to load custom mana symbols', error);
        });
        updateCustomRowTones(this.game.customManaSymbols.customColors);
        await this.game.stamps.refresh();
        this.game.watermarks.changed();
        this.game.borderColors.changed();
    }
}
