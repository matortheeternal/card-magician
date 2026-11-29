export default function focusOtherSection(cardForm) {
    const activeFaceElement = cardForm.activeFaceElement;
    const faceForm = activeFaceElement.querySelector('cm-face-form');
    const optionsForm = activeFaceElement.querySelector('cm-options-form');
    const formToFocus = optionsForm.contains(document.activeElement)
        ? faceForm
        : optionsForm;
    if (formToFocus.parentElement.open) {
        formToFocus.focusFirstField();
        return;
    }
    cardForm.addEventListener(
        'sl-after-show',
        () => formToFocus.focusFirstField(),
        { once: true }
    );
    formToFocus.parentElement.show();
}
