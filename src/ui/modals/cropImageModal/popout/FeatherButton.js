import FlyoutButton from './FlyoutButton.js';
import featherButtonHtml from './featherButton.html.js';

export default class FeatherButton extends FlyoutButton {
    render() {
        this.innerHTML = featherButtonHtml();
    }

    choose(radius) {
        this.dispatchEvent(new CustomEvent('feather-select', {
            bubbles: true,
            detail: { radius }
        }));
    }
}

customElements.define('cm-feather-button', FeatherButton);
