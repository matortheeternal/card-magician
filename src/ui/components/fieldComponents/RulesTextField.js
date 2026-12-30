import CodeField, { isLegacyRulesTextField } from './CodeField.js';
import RulesTextToolbar from './RulesTextToolbar.js';
import { applyReminderEdits } from './reminderEdits.js';
import { markParagraphBreaks } from './rulesParagraphs.js';
import { openModal } from '../../modals/modalManager.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

export default class RulesTextField extends CodeField {
    static tagName = 'cm-rules-text';

    static matches(field) {
        return field.type === 'rulesText' || isLegacyRulesTextField(field);
    }

    get rulesAssistance() {
        return window.activeGame?.oracleAssistance;
    }

    get addClosing() {
        return false;
    }

    highlight(editor) {
        const game = window.activeGame;
        if (this.rulesAssistance) game.prepareRulesSyntax?.(window.activeProject);
        super.highlight(editor);
        if (!this.usesCardInspections && game?.config?.get('highlightUnrecognizedRules'))
            this.rulesAssistance?.highlightRules(editor, this.model);
        markParagraphBreaks(editor);
    }

    render() {
        super.render();
        this.editor.addEventListener('paste', event => this.handlePaste(event), true);
        if (!this.field?.toolbar) return;
        const toolbar = new RulesTextToolbar();
        toolbar.configure(this.model, this.field.toolbar);
        this.editor.before(toolbar);
        this.editor.addEventListener('keydown', event => this.runShortcut(event), true);
    }

    bind() {
        super.bind();
        this.on('rules-text-edit', event => this.editSelection(event.detail.edit));
        this.on('rules-text-auto-reminders', () => this.autoAddReminders());
        this.on('rules-text-configure-reminders', () => this.configureReminders());
        const assistance = this.rulesAssistance;
        const config = window.activeGame?.config;
        if (!assistance) return;
        const refresh = () => this.refreshHighlighting();
        const { definitionFields } = assistance;
        if (window.activeProject && definitionFields?.length) {
            this.watch('rules-definitions', window.activeProject, definitionFields,
                       refresh);
        }
        if (!config || this.usesCardInspections) return;
        this.watch('rules-diagnostics', config, 'highlightUnrecognizedRules', refresh);
        this.watch('rules-metadata', this.model, assistance.faceFields, refresh);
        this.watchEligibility(assistance, refresh);
    }

    reminderOccurrences(code) {
        return this.rulesAssistance?.reminderOccurrences?.(this.model, code) ?? [];
    }

    autoAddReminders() {
        const choices = this.reminderOccurrences(this.jar.toString())
            .filter(({ current, recommended }) => !current && recommended)
            .map(choice => ({ ...choice, text: choice.recommended }));
        this.applyReminders(choices);
    }

    configureReminders() {
        const code = this.jar.toString();
        this.saveSelection();
        openModal('cm-reminder-text-modal', {
            code,
            occurrences: this.reminderOccurrences(code),
            onApply: choices => {
                if (this.isConnected && this.jar.toString() === code)
                    this.applyReminders(choices);
            },
            onClose: () => {
                if (this.isConnected) this.restoreEditorFocus();
            }
        });
    }

    applyReminders(choices) {
        if (!choices.some(choice => choice.current !== choice.text)) return;
        const edit = (code, start, end) => applyReminderEdits(code, start, end, choices);
        this.editSelection(edit, { historyBoundary: true });
    }

    watchEligibility(assistance, refresh) {
        const faces = assistance.getRulesCardFaces?.(this.model) ?? [];
        for (const [index, face] of faces.entries()) {
            if (face === this.model) continue;
            this.watch(`rules-eligibility-${index}`, face, assistance.eligibilityFields,
                       refresh);
        }
    }

    shortcutCommand(event) {
        return this.field?.toolbar?.primary?.find(({ shortcut }) =>
            shortcut?.matches(event));
    }

    capturesShortcut(event) {
        if (event.isComposing || event.defaultPrevented) return false;
        return Boolean(this.shortcutCommand(event));
    }

    formatPastedText(code, start, plain) {
        const format = text => this.rulesAssistance.wrapAbilityWordEmphasis(text);
        if (start === 0 || code[start - 1] === '\n') return format(plain);
        const newline = plain.indexOf('\n');
        if (newline === -1) return plain;
        return plain.slice(0, newline + 1) + format(plain.slice(newline + 1));
    }

    handlePaste(event) {
        if (!this.rulesAssistance?.wrapAbilityWordEmphasis) return;
        const plain = event.clipboardData?.getData('text/plain');
        if (!plain) return;
        const code = this.jar.toString();
        const { start, end } = this.jar.save();
        const selectionStart = Math.min(start, end, code.length);
        const formatted = this.formatPastedText(code, selectionStart, plain);
        if (formatted === plain) return;
        event.preventDefault();
        this.editSelection((current, from, to) => ({
            value: current.slice(0, from) + formatted + current.slice(to),
            selection: {
                start: from + formatted.length,
                end: from + formatted.length
            }
        }), { historyBoundary: true });
    }

    runShortcut(event) {
        if (event.isComposing || event.defaultPrevented) return;
        const command = this.shortcutCommand(event);
        if (!command) return;
        event.preventDefault();
        if (!event.repeat) this.editSelection(command.edit);
    }
}

registerField(RulesTextField);
