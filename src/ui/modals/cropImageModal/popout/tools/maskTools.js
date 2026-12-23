import BrushTool from './BrushTool.js';
import EraserTool from './EraserTool.js';
import FuzzySelectTool from './FuzzySelectTool.js';

export const maskTools = [BrushTool, EraserTool, FuzzySelectTool];

export function findMaskTool(id) {
    return maskTools.find(Tool => Tool.id === id);
}
