import ReactiveComponent from '../components/ReactiveComponent.js';
import { hotkeyBindings } from '../systems/hotkeyBindings.js';

export default class MenuHotkey extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.watch('shortcut', hotkeyBindings, '', () => this.render());
    }

    render() {
        const [primary] = this.binding.shortcuts;
        this.hidden = !primary;
        const key = document.createElement('kbd');
        key.textContent = primary ?? '';
        this.replaceChildren(key);
    }
}

customElements.define('cm-menu-hotkey', MenuHotkey);
