import FaceChoiceSnapshot from './FaceChoiceSnapshot.js';

function model(values, subcards = []) {
    return {
        fields: [{ id: 'name' }, { id: 'watermark', type: 'nested-menu' }],
        options: [
            { id: 'frame', type: 'select' },
            { id: 'hybridStyle', type: 'multiselect' }
        ],
        subcards,
        ...values
    };
}

describe('FaceChoiceSnapshot', () => {
    it('restores single-choice values and keeps other face data', () => {
        const face = model({ name: 'Forest', watermark: 'mana/g', frame: 'extended' });
        const snapshot = new FaceChoiceSnapshot(face);

        const restored = snapshot.restoreInto({
            name: 'Renamed', watermark: null, frame: 'auto', hybridStyle: ['reverse']
        });

        expect(restored).toEqual({
            name: 'Renamed',
            watermark: 'mana/g',
            frame: 'extended',
            hybridStyle: ['reverse']
        });
    });

    it('restores subcard choices inside their own data', () => {
        const subcard = { id: 'left', ...model({ frame: 'inverted', watermark: null }) };
        const face = model({ frame: 'auto', watermark: null }, [subcard]);
        const snapshot = new FaceChoiceSnapshot(face);

        const restored = snapshot.restoreInto({
            frame: 'auto', left: { name: 'Fire', frame: 'auto' }
        });

        expect(restored.left)
            .toEqual({ name: 'Fire', frame: 'inverted', watermark: null });
    });

    it('keeps its values when the restored data changes later', () => {
        const snapshot = new FaceChoiceSnapshot(model({ frame: 'extended' }));
        const restored = snapshot.restoreInto({});
        restored.frame = 'auto';

        expect(snapshot.restoreInto({}).frame).toBe('extended');
    });
});
