import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { deepStrictEqual } from 'node:assert';

const { readProject } = await import(pathToFileURL(resolve('src/editor/project.ts')));
const paths = process.argv.slice(2);
if (!paths.length) throw new Error('Provide at least one level or project JSON file.');
for (const path of paths) {
  try {
    const project = readProject(JSON.parse(await readFile(path, 'utf8')));
    deepStrictEqual(readProject(JSON.parse(JSON.stringify(project))), project);
    console.log(path, 'OK', project.scenes.map(s => s.name), 'active', project.active);
  } catch (error) {
    console.error(path, error.message);
    process.exitCode = 1;
  }
}
