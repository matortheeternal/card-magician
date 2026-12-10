import { select } from 'd3-selection';
import { scaleBand, scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { bindChartAction, bindChartSelection } from '../chartSelection.js';
import { svgCategoryPaint } from '../categoryPaint.js';
import { chartTooltipPosition, createLinesTooltip } from '../chartTooltip.js';
import { leftMargin } from './series.js';

const L = localize('statistics');
const HEIGHT = 360;
const MARGIN = { top: 20, right: 20, bottom: 48 };
const POINT_RADIUS = 4;
const SPREAD = 0.618034;
let nextChart = 0;

function requireField(definition, registry) {
    const field = registry.fields.get(definition.field);
    if (field) return field;
    throw new Error(L`Scatter charts require a registered field: ${definition.field}`);
}

function cellPoints(data, field, row, column) {
    const selection = { row: data.rows[row].id, column: data.columns[column].id };
    const records = data.getRecords(selection);
    const points = [];
    for (const record of records) {
        const value = field.value(record);
        if (value === null || !Number.isFinite(value)) continue;
        points.push({ row, column, value, record });
    }
    return points;
}

function collectPoints(data, field) {
    const points = [];
    for (const row of data.rows.keys()) {
        for (const column of data.columns.keys())
            points.push(...cellPoints(data, field, row, column));
    }
    return points;
}

function spreadPoints(points, x) {
    const counts = new Map();
    for (const point of points) {
        const index = counts.get(point.column) ?? 0;
        counts.set(point.column, index + 1);
        const offset = 0.15 + 0.7 * ((index * SPREAD) % 1);
        point.x = x(point.column) + x.bandwidth() * offset;
    }
}

function yScale(points, medians) {
    const values = points.map(point => point.value);
    values.push(...medians.filter(Number.isFinite));
    return scaleLinear([Math.min(0, ...values), Math.max(1, ...values)],
                       [HEIGHT - MARGIN.bottom, MARGIN.top]).nice();
}

function drawAxes(svg, { x, y, width, left, data, ticks, field }) {
    const bottom = HEIGHT - MARGIN.bottom;
    for (const tick of ticks) {
        svg.append('line').attr('class', 'stats-gridline')
            .attr('x1', left).attr('x2', width - MARGIN.right)
            .attr('y1', y(tick)).attr('y2', y(tick));
        svg.append('text').attr('class', 'stats-axis-tick').attr('text-anchor', 'end')
            .attr('x', left - 10).attr('y', y(tick) + 4)
            .text(data.formatValue(tick));
    }
    for (const [i, column] of data.columns.entries()) {
        svg.append('text').attr('class', 'stats-axis-tick').attr('text-anchor', 'middle')
            .attr('x', x(i) + x.bandwidth() / 2).attr('y', bottom + 22)
            .text(column.label);
    }
    svg.append('text').attr('class', 'stats-axis-label').attr('text-anchor', 'middle')
        .attr('x', (left + width - MARGIN.right) / 2)
        .attr('y', HEIGHT - 5).text(data.columnLabel);
    svg.append('text').attr('class', 'stats-axis-label').attr('transform', 'rotate(-90)')
        .attr('text-anchor', 'middle').attr('x', -(MARGIN.top + bottom) / 2)
        .attr('y', 13).text(field.label);
}

function drawMedianLine(svg, { x, y, data }) {
    const points = data.columnTotals.map((value, index) => ({ index, value }));
    const isPlotted = point => Number.isFinite(point.value);
    svg.append('path').attr('class', 'stats-scatter-median')
        .attr('d', line().defined(isPlotted)
            .x(point => x(point.index) + x.bandwidth() / 2)
            .y(point => y(point.value))(points));
}

function drawColumnRegion(svg, column, { x, data, activate }) {
    const gap = x.step() - x.bandwidth();
    const region = svg.append('rect').attr('class', 'stats-hit-region')
        .attr('x', x(column) - gap / 2).attr('y', MARGIN.top)
        .attr('width', x.step()).attr('height', HEIGHT - MARGIN.bottom - MARGIN.top)
        .attr('fill', 'transparent');
    const { id, label } = data.columns[column];
    bindChartSelection(region.node(), { column: id }, activate,
                       `${data.columnLabel} ${label}`);
}

function drawColumnRegions(svg, context) {
    for (const column of context.data.columns.keys())
        drawColumnRegion(svg, column, context);
}

function bindPointAction(mark, point, openRecord, label) {
    if (!openRecord) return;
    bindChartAction(mark.node(), () => openRecord(point.record), L`Open card: ${label}`);
}

function pointExplanation(field, point, data) {
    const explanation = field.explain?.(point.record);
    const title = explanation?.title ?? data.rows[point.row].label;
    const lines = [`${field.label}: ${data.formatValue(point.value)}`];
    return { title, lines: [...lines, ...(explanation?.lines ?? [])] };
}

function drawPoint(group, point, context) {
    const { y, data, field, tooltip, openRecord } = context;
    const { title, lines } = pointExplanation(field, point, data);
    const show = event => tooltip.show(title, lines, ...chartTooltipPosition(event));
    const mark = group.append('circle').attr('class', 'stats-scatter-point')
        .attr('cx', point.x).attr('cy', y(point.value)).attr('r', POINT_RADIUS)
        .on('pointerenter pointermove focus', show)
        .on('pointerleave blur', tooltip.hide);
    const label = `${title}: ${data.formatValue(point.value)}`;
    bindPointAction(mark, point, openRecord, label);
}

function drawPoints(svg, points, context) {
    const chartId = ++nextChart;
    for (const [i, category] of context.data.rows.entries()) {
        const id = `stats-scatter-${chartId}-${i}`;
        const paint = svgCategoryPaint(svg.node(), category, id);
        const group = svg.append('g').attr('fill', paint);
        if (category.outline) group.attr('stroke', category.outline);
        for (const point of points.filter(item => item.row === i))
            drawPoint(group, point, context);
    }
}

function renderScatter(container, data, options) {
    const { width, definition, context, activate, openRecord } = options;
    const field = requireField(definition, context.registry);
    const points = collectPoints(data, field);
    const y = yScale(points, data.columnTotals);
    const ticks = y.ticks(6);
    const left = leftMargin(ticks.map(data.formatValue));
    const x = scaleBand(data.columns.map((_, i) => i),
                        [left, width - MARGIN.right]).padding(0.1);
    spreadPoints(points, x);
    const svg = select(container).append('svg')
        .attr('viewBox', `0 0 ${width} ${HEIGHT}`)
        .attr('role', 'group').attr('aria-label', definition.title || field.label);
    drawAxes(svg, { x, y, width, left, data, ticks, field });
    drawColumnRegions(svg, { x, data, activate });
    drawMedianLine(svg, { x, y, data });
    const tooltip = createLinesTooltip(container);
    drawPoints(svg, points, { y, data, field, tooltip, openRecord });
    return tooltip;
}

export const scatterRenderer = {
    get label() { return L`Points`; },
    shape: 'matrix',
    validateDefinition(definition, registry) {
        requireField(definition, registry);
    },
    create(container) {
        let tooltip;
        return {
            render(data, options) {
                tooltip?.dispose();
                container.replaceChildren();
                tooltip = renderScatter(container, data, options);
            },
            dispose() { tooltip?.dispose(); }
        };
    }
};
