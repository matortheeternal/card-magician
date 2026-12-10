import { createMatrix } from './renderers/matrix.js';

const L = localize('statistics');

export default class ChartRenderer {
    constructor(chart) {
        this.chart = chart;
    }

    update(model) {
        this.chart.viewport.classList.toggle(
            'stats-matrix', model.renderer.shape === 'matrix'
        );
        this.chart.viewport.classList.toggle(
            'stats-chart', model.renderer.shape === 'series'
        );
        this.updateDataTable(model);
        this.updateViewport(model);
    }

    updateDataTable(model) {
        if (model.renderer.shape !== 'series' || model.definition.dataTable === false) {
            this.chart.dataDetails.hidden = true;
            this.chart.dataTable.replaceChildren();
            return;
        }
        this.chart.dataDetails.hidden = false;
        this.chart.dataTable.replaceChildren(createMatrix(model.visibleData, {
            totals: false, title: model.title,
            activate: this.selectionHandler(model)
        }));
    }

    updateViewport(model) {
        if (model.emptyMessage) return this.showEmpty(model.emptyMessage);
        if (!this.chart.viewport.clientWidth) return;
        const options = {
            definition: model.definition,
            width: Math.max(360, this.chart.viewport.clientWidth),
            context: model.context,
            activate: this.selectionHandler(model),
            openRecord: this.recordHandler(model)
        };
        const created = this.ensureRenderer(model.renderer, model.type);
        const presentation = JSON.stringify([
            model.definition, [...model.hiddenSeries], model.expanded,
            this.chart.isSelectable
        ]);
        const unchanged = this.lastData === model.data
            && this.lastPresentation === presentation;
        this.draw(model.visibleData, options, created || !unchanged);
        this.lastData = model.data;
        this.lastPresentation = presentation;
        this.chart.resizePending = false;
    }

    selectionHandler(model) {
        if (!this.chart.isSelectable) return undefined;
        return selection => this.chart.activateSelection(
            selection, model.data, model.context
        );
    }

    recordHandler(model) {
        if (!this.chart.isSelectable) return undefined;
        return record => this.chart.openRecord(record, model.context);
    }

    ensureRenderer(renderer, type) {
        if (this.renderer === renderer) return false;
        this.dispose();
        this.chart.viewport.replaceChildren();
        this.renderer = renderer;
        this.instance = renderer.create(this.chart.viewport);
        if (typeof this.instance?.render !== 'function')
            throw new Error(L`Chart renderer ${type} requires a render method`);
        return true;
    }

    draw(data, options, created) {
        if (!created && this.chart.resizePending && this.instance.resize) {
            this.instance.resize(data, options);
            return;
        }
        this.instance.render(data, options);
    }

    showEmpty(text) {
        this.dispose();
        const message = document.createElement('p');
        message.className = 'stats-chart-empty';
        message.textContent = text;
        this.chart.viewport.replaceChildren(message);
    }

    dispose() {
        this.instance?.dispose?.();
        this.instance = null;
        this.renderer = null;
    }
}
