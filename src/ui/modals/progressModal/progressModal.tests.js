import { formatTimeLeft } from './progressModal.js';

describe('formatTimeLeft', () => {
    it('gives seconds exactly when little time is left', () => {
        expect(formatTimeLeft(3)).toBe('A few seconds left');
        expect(formatTimeLeft(8.2)).toBe('About 9 s left');
    });

    it('rounds longer times so they do not flicker', () => {
        expect(formatTimeLeft(41)).toBe('About 45 s left');
        expect(formatTimeLeft(150)).toBe('About 3 min left');
    });
});
