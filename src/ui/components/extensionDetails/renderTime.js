import { formatExactTime, formatRelativeTime }
    from '../../../shared/formatRelativeTime.js';

export function renderTime(timestamp) {
    const date = new Date(timestamp);
    return (
        `<time datetime="${date.toISOString()}" title="${formatExactTime(date)}">
            ${formatRelativeTime(timestamp)}
        </time>`
    );
}
