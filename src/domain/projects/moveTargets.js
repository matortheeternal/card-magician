const PATH_SEPARATOR_PATTERN = /[\/\\]/;

function toMoveTarget({ filePath, title }) {
    const filename = filePath.split(PATH_SEPARATOR_PATTERN).pop();
    return { filePath, label: title || filename };
}

function getCandidateProjects() {
    const { config } = activeGame;
    return [...config.recentMoveTargets, ...config.recentProjects];
}

export function getMoveTargets() {
    const seenPaths = new Set([activeProject.filePath]);
    const targets = [];
    for (const project of getCandidateProjects()) {
        if (seenPaths.has(project.filePath)) continue;
        seenPaths.add(project.filePath);
        targets.push(toMoveTarget(project));
    }
    return targets;
}
