import { registerAction } from '../../systems/actionSystem.js';
import {
    applyProjectInspection, resolveInspection, toggleIgnoredInspection
} from './inspectionActions.js';
import { mostSpecificInspection } from '../fieldComponents/inspectionRanges.js';
import { findingsAt } from '../fieldComponents/inspectionTargets.js';

const TARGET = '[data-inspection-target]';

function targetFor(event) {
    return event.target.closest?.(TARGET);
}

function shownFindings(findings) {
    const specific = mostSpecificInspection(findings);
    return specific ? [specific] : findings;
}

function placementTarget(anchor) {
    return anchor.closest('cm-input')?.input ?? anchor;
}

function openPopup(form, anchor, findings) {
    const target = placementTarget(anchor);
    form.inspectionPopup.open(anchor, shownFindings(findings), { target });
}

function hoverPopup(form, event) {
    const target = targetFor(event);
    if (!target || event.buttons !== 0) return;
    const findings = shownFindings(findingsAt(target));
    form.inspectionPopup.hoverAnchor(target, findings,
                                     { target: placementTarget(target) });
}

const inspectionActions = {
    resolve: resolveInspection,
    ignore: toggleIgnoredInspection
};

function onKey(event, form) {
    if (!event.altKey || event.key !== 'Enter') return;
    const editor = event.target.closest('.codejar-editor');
    const target = targetFor(event) ?? editor;
    const findings = editor?.parentElement.inspectionsAtCaret() ?? findingsAt(target);
    if (!findings.length) return;
    event.preventDefault();
    event.stopPropagation();
    openPopup(form, target, findings);
}

export default function bindInspectionInteractions(form) {
    const hover = event => hoverPopup(form, event);
    form.on('pointerover', hover);
    form.on('pointermove', hover);
    form.on('pointerdown', () => form.inspectionPopup.dismissHover());
    form.on('pointerout', event => {
        const target = targetFor(event);
        if (!target || target.contains(event.relatedTarget)) return;
        form.inspectionPopup.leaveAnchor(target, event);
    });
    form.on('click', event => {
        const target = targetFor(event);
        if (target?.matches('button, sl-icon-button'))
            openPopup(form, target, findingsAt(target));
    });
    form.addEventListener('keydown', event => onKey(event, form), { capture: true });
    form.on('inspection-toggle-ignore', event =>
        toggleIgnoredInspection(form, event.detail));
    form.on('inspection-resolve', event => resolveInspection(form, event.detail));
    registerAction('apply-project-inspection', (finding, action) =>
        applyProjectInspection(form, finding, inspectionActions[action]));
}
