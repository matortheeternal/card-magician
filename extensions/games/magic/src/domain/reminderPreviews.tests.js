import { previewReminderTemplate } from './reminderPreviews.js';

describe('previewReminderTemplate', () => {
    it('returns no previews for plain text without markers', () => {
        expect(previewReminderTemplate('Draw a card.', 'Mistsong')).toEqual([]);
    });

    it('generates sample previews with highlighted segments for {number}', () => {
        const previews = previewReminderTemplate(
            'Target player mills {number} cards.', 'Grind'
        );
        expect(previews.map(({ label, text }) => ({ label, text }))).toEqual([
            { label: 'Grind 2', text: 'Target player mills two cards.' },
            { label: 'Grind 3', text: 'Target player mills three cards.' },
            { label: 'Grind X', text: 'Target player mills X cards.' }
        ]);
        expect(previews[0].segments.some(segment => segment.key === 'number')).toBeTrue();
    });

    it('generates mana and imperative previews for {cost}', () => {
        const previews = previewReminderTemplate(
            'Counter it unless that player {cost}.', 'Barrier'
        );
        expect(previews.map(({ label, text }) => ({ label, text }))).toEqual([
            { label: 'Barrier {2}', text: 'Counter it unless that player pays {2}.' },
            {
                label: 'Barrier—Sacrifice a creature',
                text: 'Counter it unless that player sacrifices a creature.'
            }
        ]);
    });

    it('combines multiple markers into sample previews', () => {
        const previews = previewReminderTemplate(
            'This {self} enters with {number} counters for each {type}.', 'Forge'
        );
        expect(previews[0].text).toBe(
            'This creature enters with two counters for each Elf.'
        );
        expect(previews[1].text).toBe(
            'This artifact enters with three counters for each Goblin.'
        );
    });
});
