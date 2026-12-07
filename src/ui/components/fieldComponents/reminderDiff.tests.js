import { closestReminder, diffReminderText } from './reminderDiff.js';

describe('reminderDiff', () => {
    it('identifies small word differences between similar reminders', () => {
        const a = 'It is an artifact with "{T}: Add {C}."';
        const b = 'It\'s an artifact with "{T}: Add {C}."';
        expect(closestReminder(b, [a])).toBe(a);
        const chunks = diffReminderText(a, b);
        expect(chunks.filter(c => c.kind === 'removed').map(c => c.text).join(''))
            .toBe('It is');
        expect(chunks.filter(c => c.kind === 'added').map(c => c.text).join(''))
            .toBe('It\'s');
    });

    it('returns null when no earlier reminder is sufficiently similar', () => {
        const a = 'Draw a card.';
        const b = 'Sacrifice this creature at the beginning of the next end step.';
        expect(closestReminder(b, [a])).toBeNull();
    });
});
