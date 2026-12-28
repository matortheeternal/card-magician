import popoutToolboxHtml from './popoutToolbox.html.js';

export default class PopoutToolbox extends HTMLElement {
    connectedCallback() {
        this.render();
        this.bind();
        this.update();
    }

    render() {
        this.innerHTML = popoutToolboxHtml();
    }

    bind() {
        this.editor = this.closest('cm-crop-image-modal').popoutEditor;
        this.addEventListener('click', event => this.onClick(event));
        this.editor.addEventListener('popout-state-change', () => this.update());
    }

    get toolButtons() {
        return this.querySelectorAll('[data-tool]');
    }

    get undoButton() {
        return this.querySelector('[data-action="undo"]');
    }

    get redoButton() {
        return this.querySelector('[data-action="redo"]');
    }

    get refineButton() {
        return this.querySelector('[data-action="refine"]');
    }

    get tintButton() {
        return this.querySelector('[data-action="toggleTint"]');
    }

    onClick(event) {
        const button = event.target.closest('ltc-button[variant="icon"]');
        if (!button) return;
        if (button.dataset.tool) {
            this.editor.selectTool(button.dataset.tool);
            return;
        }
        this.editor[button.dataset.action]?.();
    }

    update() {
        for (const button of this.toolButtons)
            button.classList.toggle('active', button.dataset.tool === this.editor.toolId);
        this.refineButton.disabled = !this.editor.canRefine;
        this.undoButton.disabled = !this.editor.canUndo;
        this.redoButton.disabled = !this.editor.canRedo;
        this.tintButton.querySelector('ltc-icon').name = this.editor.showTint
            ? 'eye'
            : 'eye-slash';
    }
}

customElements.define('cm-popout-toolbox', PopoutToolbox);
