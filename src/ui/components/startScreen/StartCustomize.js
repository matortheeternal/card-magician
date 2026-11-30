export default class StartCustomize extends HTMLElement {
    connectedCallback() {
        this.innerHTML = '<cm-appearance-settings compact></cm-appearance-settings>';
    }
}

customElements.define('cm-start-customize', StartCustomize);
