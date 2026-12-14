import { MODE_ICONS } from './cardListIcons.js';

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
    <div class="mode-group" role="group" aria-label="${L`View mode`}">
        <ltc-tooltip content="${L`Cards`}">
            <ltc-button variant="icon"
                class="mode-button"
                data-mode="cards"
                data-click-action="setMode"
                aria-label="${L`Cards`}"
                aria-pressed="true"
            >${MODE_ICONS.cards}</ltc-button>
        </ltc-tooltip>
        <ltc-tooltip content="${L`Combined`}">
            <ltc-button variant="icon"
                class="mode-button"
                data-mode="combined"
                data-click-action="setMode"
                aria-label="${L`Combined`}"
                aria-pressed="false"
            >${MODE_ICONS.combined}</ltc-button>
        </ltc-tooltip>
        <ltc-tooltip content="${L`Skeleton`}">
            <ltc-button variant="icon"
                class="mode-button"
                data-mode="skeleton"
                data-click-action="setMode"
                aria-label="${L`Skeleton`}"
                aria-pressed="false"
            >${MODE_ICONS.skeleton}</ltc-button>
        </ltc-tooltip>
    </div>
</div>
<div class="mode-banner" hidden></div>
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
