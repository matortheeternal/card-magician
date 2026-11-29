import { inspectionKey } from './inspectionSuppressions.js';

describe('Inspection suppression keys', () => {
    it('keeps matching text on different subcards independent', () => {
        const top = { rulesText: 'Draw a card.' };
        const bottom = { rulesText: 'Draw a card.' };
        const card = { back: { top, bottom } };
        const key = face => inspectionKey({
            inspectionId: 'test', card, face, location: { field: 'rulesText' }
        });

        expect(JSON.parse(key(top))[1]).toBe('back.top');
        expect(JSON.parse(key(bottom))[1]).toBe('back.bottom');
        expect(key(top)).not.toBe(key(bottom));
    });
});
