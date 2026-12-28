import BrushTool from './BrushTool.js';
import EraserTool from './EraserTool.js';
import FeatherTool from './FeatherTool.js';

export const maskTools = [BrushTool, EraserTool, FeatherTool];

export function findMaskTool(id) {
    return maskTools.find(Tool => Tool.id === id);
}
