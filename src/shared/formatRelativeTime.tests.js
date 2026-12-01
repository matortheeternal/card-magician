import { formatExactTime, formatRelativeTime } from './formatRelativeTime.js';

describe('Relative time formatting', () => {
    const now = Date.UTC(2026, 11, 1, 12);
    const day = 24 * 60 * 60 * 1000;
    const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

    it('uses the largest whole unit that fits the elapsed time', () => {
        expect(formatRelativeTime(now - 3 * day, now)).toBe(relative.format(-3, 'day'));
        expect(formatRelativeTime(now - 14 * day, now))
            .toBe(relative.format(-2, 'week'));
        expect(formatRelativeTime(now - 400 * day, now))
            .toBe(relative.format(-1, 'year'));
        expect(formatRelativeTime(now - 2 * 60 * 60 * 1000, now))
            .toBe(relative.format(-2, 'hour'));
    });

    it('falls back to seconds for very recent times', () => {
        expect(formatRelativeTime(now, now)).toBe(relative.format(0, 'second'));
    });

    it('formats the exact time for tooltips', () => {
        expect(formatExactTime(now)).toContain('2026');
    });
});
