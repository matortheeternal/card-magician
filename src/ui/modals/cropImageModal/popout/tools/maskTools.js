import BrushTool from './BrushTool.js';
import EraserTool from './EraserTool.js';

export const maskTools = [BrushTool, EraserTool];

export function findMaskTool(id) {
    return maskTools.find(Tool => Tool.id === id);
}
