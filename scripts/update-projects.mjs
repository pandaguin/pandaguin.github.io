import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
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
let html = await readFile(indexPath, 'utf8');
if (!html.includes('<!-- PROJECTS:START -->') || !html.includes('<!-- PROJECTS:END -->')) throw new Error('Project markers missing');
// Version changed assets so returning visitors do not keep an older stylesheet or module.
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 12);
const moduleHash = hash(await readFile(new URL('projects.mjs', dist)));
const discoveryPath = new URL('discover.js', dist);
const discovery = (await readFile(discoveryPath, 'utf8')).replace(/from '\.\/projects\.mjs(?:\?v=[a-f0-9]+)?'/, `from './projects.mjs?v=${moduleHash}'`);
await writeFile(discoveryPath, discovery);
for (const asset of ['styles.css', 'theme.js', 'app.js', 'discover.js']) {
  const version = hash(await readFile(new URL(asset, dist)));
  const attribute = asset.endsWith('.css') ? 'href' : 'src';
  html = html.replace(new RegExp(`${attribute}="${asset.replace('.', '\\.')}([^"\\s]*)"`), `${attribute}="${asset}?v=${version}"`);
}
await writeFile(indexPath, html.replace(/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/, `<!-- PROJECTS:START -->\n${projects.map(renderProject).join('\n')}\n        <!-- PROJECTS:END -->`));
await writeFile(new URL('projects.json', dist), JSON.stringify(projects, null, 2) + '\n');
console.log(`Updated ${projects.length} projects in ${fileURLToPath(dist)}`);
