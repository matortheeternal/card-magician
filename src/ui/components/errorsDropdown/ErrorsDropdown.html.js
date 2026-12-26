const L = localize('errors-dropdown');

export default (
    `<ltc-dropdown skidding="-5" placement="bottom-start">
        <ltc-button
            data-slot="trigger"
            size="small"
            class="errors-button"
            title="${L`No issues`}"
            data-click-action="showErrors"
        >
            <ltc-icon data-slot="prefix" name="check-circle"></ltc-icon>
            <span class="button-label">${L`No issues`}</span>
        </ltc-button>
        <div class="dropdown" ltc-scope>
            <div class="dropdown-header">
                <ltc-tabs publish="errors-dropdown">
                    <ltc-tab value="errors" active>${L`Errors`}</ltc-tab>
                    <ltc-tab value="warnings">${L`Warnings`}</ltc-tab>
                </ltc-tabs>
                <div class="actions">
                    <ltc-button
                        size="small"
                        data-click-action="copyAll"
                    >Copy</ltc-button>
                    <ltc-button
                        size="small"
                        data-click-action="clearAll"
                    >Clear</ltc-button>
                </div>
            </div>
            <ltc-router subscribe="errors-dropdown">
                <ltc-view value="errors" active>
                    <div class="no-content-prompt">
                        <h2>${L`No errors reported.`}</h2>
                    </div>
                </ltc-view>
                <ltc-view value="warnings">
                    <div class="no-content-prompt">
                        <h2>${L`No warnings reported.`}</h2>
                    </div>
                </ltc-view>
            </ltc-router>
        </div>
    </ltc-dropdown>`
);
