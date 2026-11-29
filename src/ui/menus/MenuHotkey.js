import ReactiveComponent from '../components/ReactiveComponent.js';
import { hotkeyBindings } from '../systems/hotkeyBindings.js';

export default class MenuHotkey extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.watch('shortcut', hotkeyBindings, '', () => this.render());
    }

    render() {
        this.hidden = !this.binding.shortcut;
        const key = document.createElement('kbd');
        key.textContent = this.binding.shortcut;
        this.replaceChildren(key);
    }
}

customElements.define('cm-menu-hotkey', MenuHotkey);
