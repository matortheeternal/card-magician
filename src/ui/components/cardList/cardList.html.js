const L = localize('card-list');

export default
`<ltc-split-panel class="problems-split" vertical disabled position="100">
<div data-slot="start" class="card-list-region">
<div class="filter-bar">
    <ltc-input
        autocomplete="off"
        placeholder="${L`Filter cards`}"
        data-keydown-action="filterInputKeyDown"
        clearable
    ></ltc-input>
    <ltc-button data-click-action="buildFilter">${L`Build`}</ltc-button>
</div>
<cm-list-view
    add-row-label="${L`Click to add a card or press Ctrl+Enter`}"
></cm-list-view>
<div class="status-bar">
    <div class="card-list-status"></div>
    <div class="card-list-selection"></div>
    <ltc-tooltip content="${L`Show Problems`}" hidden>
        <ltc-button variant="icon" aria-label="${L`Show Problems`}"
            data-click-action="toggleProblems" aria-controls="project-problems"
            aria-expanded="false">
            <ltc-icon name="exclamation-triangle"></ltc-icon>
        </ltc-button>
    </ltc-tooltip>
</div>
<div class="no-content-prompt">
    <h2>${L`This set has no cards in it.`}</h2>
    <div class="buttons-container">
        <ltc-button size="large" data-click-action="addCard">
            ${L`Add a card`}
        </ltc-button>
        <ltc-button size="large" data-click-action="openProject">
            ${L`Open a project`}
        </ltc-button>
    </div>
    <cm-recent-projects></cm-recent-projects>
</div>
</div>
<cm-project-inspections id="project-problems"
    data-slot="end" hidden></cm-project-inspections>
</ltc-split-panel>
<cm-context-menu></cm-context-menu>`;
