import platform from '../../../shared/platformAdapter.js';
import SetSkeleton from './SetSkeleton.js';

const report = createReporter({ unit: 'projectSkeleton', label: 'Project Skeleton' });

export async function loadProjectSkeleton(skeletonPath, CardClass) {
    if (!skeletonPath || !await platform.checkFileExists(skeletonPath))
        return null;
    try {
        return await SetSkeleton.load(skeletonPath, CardClass);
    } catch (error) {
        report('loadSkeleton', error, [skeletonPath]);
        log('state').error(`Failed to load skeleton file ${skeletonPath}`);
        return null;
    }
}

export async function saveProjectSkeleton(skeletonPath, skeleton) {
    if (!skeletonPath) return;
    if (!skeleton) {
        if (await platform.checkFileExists(skeletonPath))
            await platform.rmrf(skeletonPath);
        return;
    }
    await skeleton.save(skeletonPath);
}

export function ensureProjectSkeleton(project) {
    if (project.skeleton) return project.skeleton;
    project.skeleton = new SetSkeleton({
        name: project.name || 'Set Skeleton',
        game: project.game || window.activeGame?.id || ''
    });
    return project.skeleton;
}
