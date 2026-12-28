import FlyoutButton from './FlyoutButton.js';
import brushToolButtonHtml from './brushToolButton.html.js';

export default class BrushToolButton extends FlyoutButton {
    render() {
        this.innerHTML = brushToolButtonHtml({
            tool: this.getAttribute('tool'),
            icon: this.getAttribute('icon'),
            label: this.getAttribute('label')
        });
    }

    choose(size) {
        this.dispatchEvent(new CustomEvent('brush-size-select', {
            bubbles: true,
            detail: { tool: this.getAttribute('tool'), size }
        }));
    }
}

customElements.define('cm-brush-tool-button', BrushToolButton);
