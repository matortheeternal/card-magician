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
                <ltc-button data-click-action="importSkeleton" variant="outline">
                    ${L`Import .cmsk…`}
                </ltc-button>
                <ltc-button data-click-action="exportSkeleton" variant="outline">
                    ${L`Export .cmsk…`}
                </ltc-button>
                <ltc-button data-click-action="saveToLibrary" variant="outline">
                    ${L`Save to library`}
                </ltc-button>
                <ltc-button
                    data-click-action="clearSkeleton"
                    variant="outline"
                    color="danger"
                >
                    ${L`Clear skeleton`}
                </ltc-button>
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
                <ltc-select
                    class="library-select"
                    placeholder="${L`Choose a saved skeleton`}"
                ></ltc-select>
                <ltc-button data-click-action="applyLibrary" color="primary" disabled>
                    ${L`Apply`}
                </ltc-button>
                <ltc-button
                    data-click-action="deleteLibrary"
                    variant="outline"
                    color="danger"
                    disabled
                >
                    ${L`Delete`}
                </ltc-button>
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
                <ltc-button data-click-action="openCanonSetModal" color="primary">
                    ${L`Browse canon sets…`}
                </ltc-button>
            </div>
        </section>`
    );
}
