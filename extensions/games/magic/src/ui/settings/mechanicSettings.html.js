const L = localize('game-magic');

export default (
    `<div class="mechanics-layout">
        <div class="mechanic-list">
            <header class="mechanic-toolbar">
                <sl-button size="medium"
                           data-click-action="scan">${L`Autodetect`}</sl-button>
                <sl-button size="medium" variant="primary"
                           data-click-action="newMechanic">
                    ${L`Add mechanic`}
                </sl-button>
                <small role="status" class="text-muted"></small>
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
                    <sl-button data-click-action="remove" variant="danger"
                               outline>
                        ${L`Delete mechanic`}
                    </sl-button>
                </div>
            </div>
        </div>
    </div>`
);
