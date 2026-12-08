import CustomWatermarks from './CustomWatermarks.js';
import WatermarkReferences from '../references/WatermarkReferences.js';

describe('custom watermarks', () => {
    it('offers only watermarks with images, under the custom prefix', () => {
        const collection = [
            {
                id: 'Leaf', name: 'Leaf', image: { imageUrl: 'leaf.png' },
                keepColors: true
            },
            { id: 'Blank', name: 'Blank', image: null }
        ];
        const watermarks = new CustomWatermarks({ collection });
        expect(watermarks.options).toEqual([
            { id: 'custom/Leaf', name: 'Leaf', imageUrl: 'leaf.png', colored: true }
        ]);
    });

    it('renames only prefixed custom watermark references', () => {
        const references = new WatermarkReferences({ cardFields: ['watermark'] });
        expect(references.renameValue('custom/Leaf', 'Leaf', 'Tree')).toBe('custom/Tree');
        expect(references.renameValue('Leaf', 'Leaf', 'Tree')).toBe('Leaf');
        expect(references.renameValue('mana/w', 'Leaf', 'Tree')).toBe('mana/w');
    });
});
