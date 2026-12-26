const L = localize('game-magic');

export default (
    `<div class="mechanics-layout">
        <div class="mechanic-list">
            <header class="mechanic-toolbar">
                <ltc-button size="medium"
                           data-click-action="scan">${L`Autodetect`}</ltc-button>
                <ltc-button size="medium" color="primary"
                           data-click-action="newMechanic">
                    ${L`Add mechanic`}
                </ltc-button>
            </header>
            <cm-list-view tabindex="0" aria-label="${L`Mechanics`}">
            </cm-list-view>
            <div class="no-content-prompt">
                <h2>${L`No custom mechanics have been added.`}</h2>
            </div>
        </div>
        <div class="mechanic-editor">
            <div class="mechanic-form">
                <form-field model-key="draft" field-id="name"></form-field>
                <form-field model-key="draft" field-id="kind"></form-field>
                <form-field model-key="draft" field-id="linkedCard"></form-field>
                <form-field model-key="draft" field-id="tiers"></form-field>
                <form-field model-key="draft" field-id="reminders"></form-field>
                <div>
                    <ltc-button data-click-action="remove" color="danger"
                               variant="outline">
                        ${L`Delete mechanic`}
                    </ltc-button>
                </div>
            </div>
        </div>
    </div>`
);
