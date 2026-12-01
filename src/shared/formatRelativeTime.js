const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const units = [
    ['year', 365 * day],
    ['month', 30 * day],
    ['week', 7 * day],
    ['day', day],
    ['hour', hour],
    ['minute', minute]
];

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const exactTime = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long', timeStyle: 'short'
});

export function formatRelativeTime(timestamp, now = Date.now()) {
    const elapsed = timestamp - now;
    for (const [unit, size] of units) {
        if (Math.abs(elapsed) < size) continue;
        return relativeTime.format(Math.round(elapsed / size), unit);
    }
    return relativeTime.format(Math.round(elapsed / second), 'second');
}

export function formatExactTime(timestamp) {
    return exactTime.format(timestamp);
}
