import { hasInspectionRange, markInspectionRanges } from './inspectionRanges.js';
import { markInspectionTarget } from './inspectionTargets.js';
import FieldComponent from './FieldComponent.js';
import { CodeJar } from 'codejar';
import hljs from 'highlight.js/lib/core';
import yaml from 'highlight.js/lib/languages/yaml';
import xml from 'highlight.js/lib/languages/xml';
import javascript from 'highlight.js/lib/languages/javascript';
import { registerField } from '../../systems/fieldComponentRegistry.js';

hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('js', javascript);

function fixYAML(editor) {
    const stringSpans = editor.querySelectorAll('.hljs-string');
    stringSpans.forEach(stringSpan => {
        const next = stringSpan.nextSibling;
        if (!next) return;
        if (next.nodeType !== Node.TEXT_NODE && next.textContent === ':') {
            stringSpan.className = 'hljs-attr';
            stringSpan.textContent = stringSpan.textContent + ':';
            next.remove();
        }
    });
}

export function isLegacyRulesTextField(field) {
    return field.type === 'code' && field.id === 'rulesText' && field.syntax === 'mtg';
}

export default class CodeField extends FieldComponent {
    static tagName = 'cm-code';
    jar = null;
    #lastSelection;
    #inspectionText;
    #inspectionKey;
    #inspectionRanges = [];
    #fieldWarnings = [];

    static matches(field) {
        return field.type === 'code' && !isLegacyRulesTextField(field);
    }

    get usesCardInspections() {
        return window.activeGame?.cardInspector && this.closest('cm-card-form');
    }

    setInspectionFindings(findings) {
        const text = this.value ?? '';
        const marks = findings.map(({ label, location, key }) => [label, location, key]);
        const key = JSON.stringify(marks);
        if (key === this.#inspectionKey && text === this.#inspectionText) return;
        this.#inspectionText = text;
        this.#inspectionKey = key;
        this.#inspectionRanges = findings.filter(hasInspectionRange);
        this.#fieldWarnings = findings.filter(finding => !hasInspectionRange(finding));
        this.refreshHighlighting();
    }

    markInspections(editor, code) {
        const current = code === this.#inspectionText;
        const warnings = current ? this.#fieldWarnings : [];
        editor.classList.toggle('inspection-warning', warnings.length > 0);
        markInspectionTarget(editor, warnings);
        if (current) markInspectionRanges(editor, this.#inspectionRanges);
    }

    inspectionsAtCaret() {
        if (this.editor.textContent !== this.#inspectionText) return [];
        const selection = window.getSelection();
        if (!this.editor.contains(selection?.focusNode)) return this.#fieldWarnings;
        const { end } = this.jar.save();
        const marks = this.#inspectionRanges.filter(({ location }) =>
            location.start <= end && location.end >= end);
        return [...marks, ...this.#fieldWarnings];
    }

    get editor() {
        return this.querySelector('.codejar-editor');
    }

    highlight(editor) {
        const syntax = this.field.syntax || 'plaintext';
        if (!hljs.getLanguage(syntax)) return;
        const code = editor.textContent;
        editor.innerHTML = hljs.highlight(code, { language: syntax }).value;
        if (syntax === 'yaml') fixYAML(editor);
        if (this.usesCardInspections) this.markInspections(editor, code);
    }

    get addClosing() {
        return Boolean(this.field.syntax && this.field.syntax !== 'plaintext');
    }

    bind() {
        this.on('focusout', event => {
            if (event.target === this.editor) this.saveSelection();
        });
    }

    saveSelection() {
        const selection = window.getSelection();
        if (!this.editor.contains(selection?.anchorNode)
            || !this.editor.contains(selection.focusNode)) return;
        this.#lastSelection = this.jar.save();
    }

    restoreEditorFocus() {
        const code = this.jar.toString();
        const position = this.#lastSelection ?? { start: code.length, end: code.length };
        this.editor.focus();
        this.jar.restore({ ...position });
        return position;
    }

    editSelection(edit, options) {
        this.saveSelection();
        const code = this.jar.toString();
        const position = this.restoreEditorFocus();
        const start = Math.min(position.start, position.end, code.length);
        const end = Math.min(Math.max(position.start, position.end), code.length);
        const { value, selection } = edit(code, start, end);
        this.jar.recordHistory();
        this.jar.updateCode(value, false);
        this.jar.restore(selection);
        this.jar.recordHistory();
        this.#lastSelection = selection;
        this.onChange(value, options);
    }

    refreshHighlighting() {
        const editor = this.editor;
        const position = editor.matches(':focus') ? this.jar.save() : null;
        this.highlight(editor);
        if (position) this.jar.restore(position);
    }

    inputValue(value) {
        this.#lastSelection = undefined;
        this.jar.updateCode(value, false);
        this.onChange(value);
    }

    loadValue() {
        if (this.jar.toString() === this.value) return;
        this.#lastSelection = undefined;
        this.jar.updateCode(this.value, false);
    }

    renderLabel() {
        if (!this.field.label) return;
        const labelElement = document.createElement('div');
        labelElement.className = 'code-field-label';
        labelElement.textContent = this.field.label;
        this.appendChild(labelElement);
    }

    render() {
        if (!this.model || !this.field) return;
        this.jar?.destroy();
        this.#lastSelection = undefined;
        this.innerHTML = '';
        this.renderLabel();
        const editor = document.createElement('div');
        editor.classList.add('codejar-editor');
        editor.classList.add(`language-${this.field.syntax || 'plaintext'}`);
        this.appendChild(editor);
        this.jar = CodeJar(editor, target => this.highlight(target), {
            addClosing: this.addClosing,
            tab: '    ',
            spellcheck: false
        });
        this.loadValue();
        this.jar.onUpdate(code => this.onChange(code));
    }

    async getChangedValue(code) {
        return code;
    }
}

registerField(CodeField);
