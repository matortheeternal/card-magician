import { renderSetSymbol } from '../../domain/setSymbol/renderSetSymbol.js';

const L = localize('magic');

export default class EditSetSymbol extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            edit: () => activeProject.editSetSymbol(),
            setupSIE: () => this.closest('cm-settings-workspace')
                ?.selectNavItem('cm-set-icon-editor-settings')
        });
        this.watch('symbol', activeProject, 'symbol', () => this.renderSymbols());
    }

    get rarities() {
        return ['common', 'uncommon', 'rare', 'mythic', 'special'];
    }

    get symbolsContainer() {
        return this.querySelector('.symbols-container');
    }

    renderSymbols() {
        this.symbolsContainer.replaceChildren();
        for (const rarity of this.rarities) {
            const element = document.createElement('div');
            element.innerHTML = renderSetSymbol(activeProject.symbol, rarity);
            element.title = rarity;
            this.symbolsContainer.append(element);
        }
    }

    get offersSetIconEditorSetup() {
        return activeGame.platform.canLaunchExternalEditors
            && !activeGame.config.get('setIconEditorPath', '');
    }

    renderEditButton() {
        if (!activeProject.canEditSetSymbol) return '';
        return (
            `<ltc-button size="small" data-click-action="edit" color="primary">
                ${L`Edit`}
            </ltc-button>`
        );
    }

    renderSetupButton() {
        if (!this.offersSetIconEditorSetup) return '';
        return (
            `<ltc-button size="small" data-click-action="setupSIE">
                ${L`Use Set Icon Editor`}
            </ltc-button>`
        );
    }

    render() {
        this.innerHTML = (
            `<label>${L`Set Symbol`}</label>
            <div class="symbols-container"></div>
            <div class="actions">
                ${this.renderEditButton()}
                ${this.renderSetupButton()}
            </div>`
        );
        this.renderSymbols();
    }
}

customElements.define('cm-edit-set-symbol', EditSetSymbol);
