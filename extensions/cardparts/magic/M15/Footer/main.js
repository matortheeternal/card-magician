const L = localize('module-M15-footer');

export default class FooterModule extends CardMagicianModule {
    static createFields() {
        return [
            { id: 'illustrator', label: L`Illustrator`, projectDefault: 'illustrator' },
            { id: 'designer', label: L`Designer`, projectDefault: 'designer' },
            { id: 'autoCollectorNumber', label: L`Auto Collector Number` },
            { id: 'collectorNumber', label: L`Collector Number` },
            { id: 'setCode', label: L`Set Code`, projectDefault: 'setCode' },
            { id: 'language', label: L`Language`, projectDefault: 'language' },
            { id: 'footnote', label: L`Footnote`, projectDefault: 'footnote' },
            { id: 'legalText', label: L`Legal Text`, projectDefault: 'legalText' },
            { id: 'showFooterOverrides', default: false }
        ];
    }

    async init() {
        this.initFieldPlaceholders();
        this.brushSvg = await this.loadFile('assets/art.svg');
        this.wrenchSvg = await this.loadFile('assets/designer.svg');
    }

    initFieldPlaceholders() {
        const fields = Object.fromEntries(
            this.fields.map(field => [field.id, field])
        );
        fields.illustrator.placeholder = activeProject.illustrator;
        fields.designer.placeholder = activeProject.designer;
        fields.footnote.placeholder = activeProject.footnote;
        fields.setCode.placeholder = activeProject.setCode;
        fields.language.placeholder = activeProject.language;
        fields.legalText.placeholder = activeProject.legalText;
        this.collectorNumberField = fields.collectorNumber;
    }

    updateCollectorNumberPlaceholder(card) {
        this.collectorNumberField.placeholder = card.autoCollectorNumber;
        changed(this.collectorNumberField, 'placeholder');
    }

    bind(card, watch) {
        watch(card, [
            'rarityCharacter', 'autoCollectorNumber', 'collectorNumber',
            'setCode', 'language', 'illustrator', 'designer'
        ], () => this.requestRender({ render: 'renderInfo' }));
        watch(activeProject, [
            'rarityOrder', 'language', 'illustrator', 'designer', 'setCode'
        ], () => this.requestRender({ render: 'renderInfo' }));
        watch(card, ['footnote', 'legalText'],
              () => this.requestRender({ render: 'renderLegal' })
        );
        watch(activeProject, ['footnote', 'legalText'],
              () => this.requestRender({ render: 'renderLegal' })
        );
        watch(card, 'autoCollectorNumber',
              () => this.updateCollectorNumberPlaceholder(card)
        );
        this.bindFooterColor(card, watch);
    }

    bindFooterColor(card, watch) {
        this.applyFooterColor(card);
        watch(card, [
            'borderColor', 'activeFrame', 'superType', 'subType', 'rulesText'
        ], () => this.applyFooterColor(card));
        watch(activeProject, 'defaultBorderColor', () => this.applyFooterColor(card));
        watch(activeGame.borderColors, 'presets', () => this.applyFooterColor(card));
    }

    footerColor(card) {
        const frame = typeof card.activeFrame === 'function'
            ? card.activeFrame()
            : card.activeFrame;
        if (!frame?.footerOverBorder) return 'white';
        return activeGame.borderColors.textColorFor(card.resolved?.borderColor);
    }

    applyFooterColor(card) {
        const footer = card.dom?.root?.querySelector('.footer');
        if (!footer) return;
        footer.style.setProperty('--footer-color', this.footerColor(card));
    }

    renderSetCodeAndLanguage(card) {
        const setCode = this.escapeHTML(card.setCode || activeProject.setCode || '');
        const language = this.escapeHTML(card.language || activeProject.language || '');
        return `<div class="set-code">${setCode} &bullet; ${language}</div>`;
    }

    renderCredit(name, icon, kind) {
        if (!name) return '';
        return (
            `<div class="credit credit-${kind}">
                <div class="credit-icon">${icon}</div>
                <div class="credit-name">${this.escapeHTML(name)}</div>
            </div>`
        );
    }

    renderCredits(card) {
        const illustrator = card.illustrator || activeProject.illustrator || '';
        const designer = card.designer || activeProject.designer || '';
        return (
            `<div class="credits">
                ${this.renderCredit(illustrator, this.brushSvg, 'illustrator')}
                ${this.renderCredit(designer, this.wrenchSvg, 'designer')}
            </div>`
        );
    }

    renderInfo(card) {
        const number = card.collectorNumber || card.autoCollectorNumber || '';

        return activeProject.rarityOrder === 'after' ? (
            `<div class="column">
                <div>${this.escapeHTML(number)}</div>
                ${this.renderSetCodeAndLanguage(card)}
            </div>
            <div class="column">
                <div>${card.rarityCharacter}</div>
                ${this.renderCredits(card)}
            </div>`
        ) : (
            `<div class="row">
                <div>${card.rarityCharacter}</div>
                <div>${this.escapeHTML(number)}</div>
            </div>
            <div class="row">
                ${this.renderSetCodeAndLanguage(card)}
                ${this.renderCredits(card)}
            </div>`
        );
    }

    legalText(card) {
        return card.legalText || activeProject.legalText;
    }

    renderFootnote(card) {
        const footnote = card.footnote || activeProject.footnote;
        if (!footnote) return '';
        return `<div class="footnote">${this.escapeHTML(footnote)}</div>`;
    }

    renderLegal(card) {
        return `${this.renderFootnote(card)}<div>${this.legalText(card) || ''}</div>`;
    }
}
