const L = localize('settings');

export default function renderSkeletonSettingsHtml(hasGenerator) {
    const hiddenAttr = hasGenerator ? '' : 'hidden';
    return (
        `<section>
            <header>
                <h3>${L`Current project skeleton`}</h3>
                <p class="text-muted">
                    ${L`Placeholder slots shown in Combined and Skeleton modes.`}
                </p>
            </header>
            <p class="skeleton-summary"></p>
            <div class="action-row">
                <sl-button data-click-action="importSkeleton" outline>
                    ${L`Import .cmsk…`}
                </sl-button>
                <sl-button data-click-action="exportSkeleton" outline>
                    ${L`Export .cmsk…`}
                </sl-button>
                <sl-button data-click-action="saveToLibrary" outline>
                    ${L`Save to library`}
                </sl-button>
                <sl-button data-click-action="clearSkeleton" variant="danger" outline>
                    ${L`Clear skeleton`}
                </sl-button>
            </div>
        </section>
        <section>
            <header>
                <h3>${L`Skeleton library`}</h3>
                <p class="text-muted">
                    ${L`Apply a saved skeleton. Edits stay local to this project.`}
                </p>
            </header>
            <div class="picker-row">
                <sl-select
                    class="library-select"
                    placeholder="${L`Choose a saved skeleton`}"
                    hoist
                ></sl-select>
                <sl-button data-click-action="applyLibrary" variant="primary" disabled>
                    ${L`Apply`}
                </sl-button>
                <sl-button
                    data-click-action="deleteLibrary"
                    variant="danger"
                    outline
                    disabled
                >
                    ${L`Delete`}
                </sl-button>
            </div>
        </section>
        <section class="generator-section" ${hiddenAttr}>
            <header>
                <h3>${L`Generate from canon set`}</h3>
                <p class="text-muted">
                    ${L`Compare canon set sizes and colors to generate a .cmsk skeleton.`}
                </p>
            </header>
            <div class="action-row">
                <sl-button data-click-action="openCanonSetModal" variant="primary">
                    ${L`Browse canon sets…`}
                </sl-button>
            </div>
        </section>`
    );
}
