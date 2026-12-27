import ClassicImporter from './cardImporters/ClassicImporter.js';
import ClassicShiftedImporter from './cardImporters/ClassicShiftedImporter.js';
import ClassicArtbgImporter from './cardImporters/ClassicArtbgImporter.js';
import ClassicShiftedArtbgImporter from './cardImporters/ClassicShiftedArtbgImporter.js';
import ClassicClearImporter from './cardImporters/ClassicClearImporter.js';
import ClassicTokenImporter from './cardImporters/ClassicTokenImporter.js';
import ClassicSagaImporter from './cardImporters/ClassicSagaImporter.js';
import M15MainframeTokensImporter from './cardImporters/M15MainframeTokensImporter.js';
import M15MainframeDFCImporter from './cardImporters/M15MainframeDFCImporter.js';
import M15AlteredImporter from './cardImporters/M15AlteredImporter.js';
import M15PrototypeImporter from './cardImporters/M15PrototypeImporter.js';
import M15MutateImporter from './cardImporters/M15MutateImporter.js';
import M15StationImporter from './cardImporters/M15StationImporter.js';
import M15LevelerImporter from './cardImporters/M15LevelerImporter.js';
import M15FallbackImporter from './cardImporters/M15FallbackImporter.js';
import M15AdventureImporter from './cardImporters/M15AdventureImporter.js';
import M15AftermathImporter from './cardImporters/M15AftermathImporter.js';
import M15BattleImporter from './cardImporters/M15BattleImporter.js';
import M15SplitImporter from './cardImporters/M15SplitImporter.js';
import M15ClassImporter from './cardImporters/M15ClassImporter.js';
import M15SagaImporter from './cardImporters/M15SagaImporter.js';
import M15FullArtBasicLandImporter from './cardImporters/M15FullArtBasicLandImporter.js';
import M15EmblemImporter from './cardImporters/M15EmblemImporter.js';
import M20EmblemImporter from './cardImporters/M20EmblemImporter.js';
import M15FlipImporter from './cardImporters/M15FlipImporter.js';
import eighthImporters from './cardImporters/eighth/eighthImporters.js';

const cardImporters = [
    ClassicImporter,
    ClassicShiftedImporter,
    ClassicArtbgImporter,
    ClassicShiftedArtbgImporter,
    ClassicClearImporter,
    ClassicTokenImporter,
    ClassicSagaImporter,
    ...eighthImporters,
    M15MainframeTokensImporter,
    M15EmblemImporter,
    M20EmblemImporter,
    M15MainframeDFCImporter,
    M15PrototypeImporter,
    M15MutateImporter,
    M15StationImporter,
    M15LevelerImporter,
    M15AlteredImporter,
    M15AdventureImporter,
    M15AftermathImporter,
    M15FlipImporter,
    M15BattleImporter,
    M15SplitImporter,
    M15ClassImporter,
    M15SagaImporter,
    M15FullArtBasicLandImporter,
    M15FallbackImporter
];

export function importerForStylesheet(stylesheet) {
    return cardImporters.find(({ expectedStylesheet }) => {
        return expectedStylesheet === stylesheet;
    });
}

export function createImporter(mseSet, mseCard, cmCard, adapter) {
    for (const CardImporter of cardImporters) {
        if (CardImporter.match(mseCard, mseSet))
            return new CardImporter(mseCard, cmCard, mseSet, adapter);
    }
}
