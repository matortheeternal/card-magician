import MagicEditorSettings from './MagicEditorSettings.js';
import MechanicSettings from './MechanicSettings.js';
import FaceSymbolSettings from './FaceSymbolSettings.js';
import CustomColorSettings from './CustomColorSettings.js';
import CustomSymbolSettings from './CustomSymbolSettings.js';
import CustomStampSettings from './CustomStampSettings.js';
import CustomWatermarkSettings from './CustomWatermarkSettings.js';
import CustomBorderColorSettings from './CustomBorderColorSettings.js';
import SetIconEditorSettings from './SetIconEditorSettings.js';
import CardImageImportSettings from './CardImageImportSettings.js';
import MagicProjectDetails from './MagicProjectDetails.js';
import InspectionSettings from './inspections/InspectionSettings.js';

export function registerSettings(game) {
    game.registerSettings(MagicEditorSettings);
    game.registerSettings(MechanicSettings);
    game.registerSettings(FaceSymbolSettings);
    game.registerSettings(CustomColorSettings);
    game.registerSettings(CustomSymbolSettings);
    game.registerSettings(CustomStampSettings);
    game.registerSettings(CustomWatermarkSettings);
    game.registerSettings(CustomBorderColorSettings);
    if (game.platform.canLaunchExternalEditors)
        game.registerSettings(SetIconEditorSettings);
    if (game.platform.canRunCardReader)
        game.registerSettings(CardImageImportSettings);
    game.registerSettings(MagicProjectDetails);
    game.registerSettings(InspectionSettings);
}
