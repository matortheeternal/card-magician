const L = localize('edit-locales-modal');

export default
`<div class="select-bar">
    <form-field field-id="selectedLocaleId"></form-field>
    <ltc-tooltip content="${L`Create new locale`}">
        <ltc-button
            variant="icon"
            aria-label="${L`Create new locale`}"
            data-click-action="createNewLocale"
        ><ltc-icon name="plus-lg"></ltc-icon></ltc-button>
    </ltc-tooltip>
    <ltc-tooltip content="${L`Open locales folder`}">
        <ltc-button
            variant="icon"
            aria-label="${L`Open locales folder`}"
            data-click-action="openLocalesFolder"
        ><ltc-icon name="folder2-open"></ltc-icon></ltc-button>
    </ltc-tooltip>
</div>
<div class="locale-fields-container"></div>
<div class="editor-status-bar">
    <div class="status-message"></div>
    <div class="stats"></div>
</div>`;
