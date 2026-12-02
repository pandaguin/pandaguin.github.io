import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fetchRepositories, makeProject, discoverLogo, discoverRelease, renderProject } from '../dist/projects.mjs';

const dist = new URL('../dist/', import.meta.url);
const overrides = JSON.parse(await readFile(new URL('project-overrides.json', dist), 'utf8'));
const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
const repositories = await fetchRepositories(fetch, headers);
if (!repositories.length) throw new Error('Refusing to replace the snapshot with an empty collection');
const order = Object.keys(overrides);
repositories.sort((a, b) => {
  const ai = order.indexOf(a.name), bi = order.indexOf(b.name);
  return (ai < 0 ? Infinity : ai) - (bi < 0 ? Infinity : bi) || a.name.localeCompare(b.name);
});
const projects = await Promise.all(repositories.map(async repo => {
  const project = makeProject(repo, overrides[repo.name]);
  if (!project.logo && !project.wordmark) project.logo = await discoverLogo(repo, fetch, headers);
  if (!project.url) {
    const release = await discoverRelease(repo, fetch, headers);
    if (release) Object.assign(project, { url: release, action: 'View release', platform: 'Release' });
  }
  return project;
}));
const indexPath = new URL('index.html', dist);
const html = await readFile(indexPath, 'utf8');
if (!html.includes('<!-- PROJECTS:START -->') || !html.includes('<!-- PROJECTS:END -->')) throw new Error('Project markers missing');
await writeFile(indexPath, html.replace(/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/, `<!-- PROJECTS:START -->\n${projects.map(renderProject).join('\n')}\n        <!-- PROJECTS:END -->`));
await writeFile(new URL('projects.json', dist), JSON.stringify(projects, null, 2) + '\n');
console.log(`Updated ${projects.length} projects in ${fileURLToPath(dist)}`);
