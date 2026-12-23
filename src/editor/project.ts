import { validate, type Level } from './level.ts';

// Scene numbers stay stable when names, terrain or spawn points change.
export interface Project {
  version: 2;
  active: number;
  scenes: Level[];
}

export function single(level: Level): Project {
  return { version: 2, active: 0, scenes: [level] };
}

export function readProject(value: unknown): Project {
  const data = value as Project | Level;
  const project = data?.version === 1 ? single(data) : data;
  if (project?.version !== 2 || !Array.isArray(project.scenes) ||
      !Number.isInteger(project.active) || !project.scenes[project.active]) {
    throw new Error('Expected a level or a scene project with a starting scene.');
  }
  for (const [index, scene] of project.scenes.entries()) {
    validate(scene);
    for (const link of scene.links ?? []) {
      if (link.to === index || !project.scenes[link.to]) throw new Error('Choose a different scene as the destination.');
    }
  }
  return project;
}

export function appendScenes(project: Project, addition: Project): Project {
  const offset = project.scenes.length;
  const scenes = addition.scenes.map(scene => ({
    ...scene, links: scene.links?.map(link => ({ ...link, to: link.to + offset })),
  }));
  return { version: 2, active: offset + addition.active, scenes: [...project.scenes, ...scenes] };
}
