import popoutToolboxHtml from './popoutToolbox.html.js';

export default class PopoutToolbox extends HTMLElement {
    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = popoutToolboxHtml();
    }

    bind() {
        this.editor = this.closest('cm-crop-image-modal').popoutEditor;
        this.addEventListener('click', event => this.onClick(event));
        this.editor.addEventListener('popout-state-change', () => this.update());
        this.addEventListener('brush-size-select', event => {
            this.editor.selectBrush(event.detail);
        });
        this.addEventListener('feather-select', event => {
            this.editor.feather(event.detail.radius);
        });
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

    get brushButtons() {
        return this.querySelectorAll('cm-brush-tool-button');
    }

    get featherButton() {
        return this.querySelector('cm-feather-button');
    }

    get refineButton() {
        return this.querySelector('[data-action="refine"]');
    }

    get clearButton() {
        return this.querySelector('[data-action="clear"]');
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
        this.refineButton.loading = this.editor.refining;
        this.refineButton.disabled = !this.editor.canRefine && !this.editor.refining;
        this.clearButton.disabled = !this.editor.canEdit;
        this.undoButton.disabled = !this.editor.canUndo;
        const { size } = this.editor.brush;
        for (const button of this.brushButtons) button.selectedOption = size;
        this.featherButton.disabled = !this.editor.canRefine;
        this.redoButton.disabled = !this.editor.canRedo;
        this.tintButton.querySelector('ltc-icon').name = this.editor.showTint
            ? 'eye'
            : 'eye-slash';
    }
}

customElements.define('cm-popout-toolbox', PopoutToolbox);
