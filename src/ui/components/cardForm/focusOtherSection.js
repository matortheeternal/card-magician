export default function focusOtherSection(cardForm) {
    const activeFaceElement = cardForm.activeFaceElement;
    const faceForm = activeFaceElement.querySelector('cm-face-form');
    const optionsForm = activeFaceElement.querySelector('cm-options-form');
    const formToFocus = optionsForm.contains(document.activeElement)
        ? faceForm
        : optionsForm;
    const details = formToFocus.closest('ltc-details');
    if (details.open) {
        formToFocus.focusFirstField();
        return;
    }
    cardForm.addEventListener(
        'ltc-after-show',
        () => formToFocus.focusFirstField(),
        { once: true }
    );
    details.show();
}
