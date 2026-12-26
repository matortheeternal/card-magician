const L = localize('card-form');

export default
`<div class="face-actions">
    <ltc-button-group>
        <ltc-button
            class="toggle-face-front"
            color="primary"
            data-click-action="toggleFront"
        ></ltc-button>
        <ltc-button
            class="toggle-face-back"
            color="default"
            data-click-action="toggleBack"
        ></ltc-button>
    </ltc-button-group>

    <ltc-button
        class="preview-card"
        color="success"
        data-click-action="showPreview"
    >${L`Preview`}</ltc-button>

    <ltc-button
        variant="icon"
        class="close-form"
        aria-label="${L`Close editor`}"
        data-click-action="closeForm"
    ><ltc-icon name="x-lg"></ltc-icon></ltc-button>
</div>

<ul class="inspection-summary" aria-label="${L`Inspection warnings`}" hidden></ul>

<cm-inspection-popup></cm-inspection-popup>

<div class="face-front">
    <ltc-details summary="${L`Fields`}" open>
        <cm-face-form data-face-id="front"></cm-face-form>
    </ltc-details>
    <ltc-details summary="${L`Options`}">
        <cm-options-form data-face-id="front"></cm-options-form>
    </ltc-details>
</div>
<div class="face-back" hidden>
    <ltc-details summary="${L`Fields`}" open>
        <cm-face-form data-face-id="back"></cm-face-form>
    </ltc-details>
    <ltc-details summary="${L`Options`}">
        <cm-options-form data-face-id="back"></cm-options-form>
    </ltc-details>
    <ltc-button
        class="remove-back-face"
        color="danger"
        variant="outline"
        data-click-action="removeBack"
    >
        ${L`Remove Back Face`}
    </ltc-button>
</div>`;
