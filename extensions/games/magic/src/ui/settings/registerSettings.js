import MagicEditorSettings from './MagicEditorSettings.js';
import MechanicSettings from './MechanicSettings.js';
import FaceSymbolSettings from './FaceSymbolSettings.js';
import CustomManaSymbolSettings from './CustomManaSymbolSettings.js';
import CustomStampSettings from './CustomStampSettings.js';
import CustomWatermarkSettings from './CustomWatermarkSettings.js';
import CustomBorderColorSettings from './CustomBorderColorSettings.js';
import SetIconEditorSettings from './SetIconEditorSettings.js';
import MagicProjectDetails from './MagicProjectDetails.js';
import InspectionSettings from './inspections/InspectionSettings.js';

export function registerSettings(game) {
    game.registerSettings(MagicEditorSettings);
    game.registerSettings(MechanicSettings);
    game.registerSettings(FaceSymbolSettings);
    game.registerSettings(CustomManaSymbolSettings);
    game.registerSettings(CustomStampSettings);
    game.registerSettings(CustomWatermarkSettings);
    game.registerSettings(CustomBorderColorSettings);
    if (game.platform.canLaunchExternalEditors)
        game.registerSettings(SetIconEditorSettings);
    game.registerSettings(MagicProjectDetails);
    game.registerSettings(InspectionSettings);
}
