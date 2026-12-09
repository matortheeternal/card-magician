import { seriesColor } from './categoryPaint.js';
import { categorySymbol } from './categoryLabel.js';

let nextTooltip = 0;

export function chartTooltipPosition(event) {
    if (event.type.startsWith('pointer')) return [event.clientX, event.clientY];
    const bounds = event.currentTarget.getBoundingClientRect();
    return [bounds.left + bounds.width / 2, bounds.top];
}

function watchScroll(floating, hide, signal) {
    if (!floating) return;
    document.addEventListener('scroll', hide, { capture: true, signal });
}

function tooltipCoordinates(element, container, floating, x, y) {
    if (!floating) {
        return {
            left: Math.max(0, Math.min(container.clientWidth - element.offsetWidth,
                                       x - element.offsetWidth / 2)),
            top: y
        };
    }
    return {
        left: Math.max(8, Math.min(window.innerWidth - element.offsetWidth - 8, x + 12)),
        top: Math.max(8, Math.min(y + 12, window.innerHeight - element.offsetHeight - 8))
    };
}

function createTooltipElement(container, floating) {
    const element = document.createElement('div');
    element.id = `stats-chart-tooltip-${++nextTooltip}`;
    element.className = 'stats-chart-tooltip';
    element.classList.toggle('stats-chart-tooltip-floating', floating);
    element.role = 'tooltip';
    element.hidden = true;
    const heading = document.createElement('strong');
    element.appendChild(heading);
    container.appendChild(element);
    return { element, heading };
}

function createTooltip(container, floating, fill) {
    const { element, heading } = createTooltipElement(container, floating);
    const hide = () => { element.hidden = true; };
    const abort = new AbortController();
    watchScroll(floating, hide, abort.signal);
    return {
        element,
        hide,
        show(title, values, x, y = 8) {
            heading.textContent = title;
            fill(element, values);
            element.hidden = false;
            const { left, top } = tooltipCoordinates(element, container, floating, x, y);
            element.style.left = `${left}px`;
            element.style.top = `${top}px`;
        },
        dispose() {
            abort.abort();
            element.remove();
        }
    };
}

function categoryRow(category) {
    const row = document.createElement('div');
    row.className = 'stats-tooltip-row';
    row.style.setProperty('--series-color', seriesColor(category.color));
    const label = document.createElement('span');
    label.textContent = category.label;
    const count = document.createElement('strong');
    row.append(categorySymbol(category), label, count);
    return { row, count };
}

export function createChartTooltip(container, categories, describeValue, {
    floating = false
} = {}) {
    const rows = categories.map(categoryRow);
    const tooltip = createTooltip(container, floating, (element, values) => {
        rows.forEach(({ count }, i) => {
            count.textContent = describeValue(values[i]);
        });
    });
    tooltip.element.append(...rows.map(({ row }) => row));
    return tooltip;
}

function lineElement(text) {
    const line = document.createElement('div');
    line.textContent = text;
    return line;
}

export function createLinesTooltip(container) {
    return createTooltip(container, true, (element, lines) => {
        element.replaceChildren(element.firstElementChild, ...lines.map(lineElement));
    });
}
