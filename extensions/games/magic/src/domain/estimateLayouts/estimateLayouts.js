import SplitEstimateLayout from './SplitEstimateLayout.js';
import AdventureEstimateLayout from './AdventureEstimateLayout.js';
import DoubleFacedEstimateLayout from './DoubleFacedEstimateLayout.js';
import EstimateLayout from './EstimateLayout.js';

const LAYOUTS = [
    SplitEstimateLayout,
    AdventureEstimateLayout,
    DoubleFacedEstimateLayout,
    EstimateLayout
];

export function estimateLayout(card) {
    const Layout = LAYOUTS.find(layout => layout.matches(card));
    return new Layout(card);
}
