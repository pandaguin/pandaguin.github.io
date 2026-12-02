import { fetchRepositories, makeProject, discoverLogo, discoverRelease, renderProject } from './projects.mjs?v=643796eae4f8';

const grid = document.querySelector('.projects');
// Repository artwork is optional; a missing image becomes a readable monogram.
grid.addEventListener('error', event => {
  const image = event.target;
  if (image.matches?.('.project-logo')) {
    image.hidden = true;
    const fallback = image.parentElement.querySelector('.monogram');
    if (fallback) fallback.hidden = false;
  }
}, true);
for (const image of grid.querySelectorAll('img')) {
  if (image.complete && !image.naturalWidth) image.dispatchEvent(new Event('error'));
}

async function updateProjects() {
  try {
    const [repositories, overridesResponse, snapshotResponse] = await Promise.all([
      fetchRepositories(), fetch('project-overrides.json', { cache: 'no-cache' }), fetch('projects.json', { cache: 'no-cache' })
    ]);
    if (!overridesResponse.ok || !snapshotResponse.ok) return;
    const overrides = await overridesResponse.json();
    const snapshot = await snapshotResponse.json();
    const saved = new Map(snapshot.map(project => [project.repo, project]));
    const order = Object.keys(overrides);
    repositories.sort((a, b) => {
      const ai = order.indexOf(a.name), bi = order.indexOf(b.name);
      return (ai < 0 ? Infinity : ai) - (bi < 0 ? Infinity : bi) || a.name.localeCompare(b.name);
    });
    const projects = repositories.map(repo => makeProject(repo, overrides[repo.name], saved.get(repo.name)));
    // Keep the published snapshot visible until GitHub has returned the entire list.
    if (!projects.length) return;
    grid.innerHTML = projects.map(renderProject).join('\n');
    await Promise.all(repositories.map(async (repo, index) => {
      const project = projects[index];
      const [logo, release] = await Promise.all([
        project.logo || project.wordmark ? null : discoverLogo(repo),
        project.url ? null : discoverRelease(repo)
      ]);
      if (!logo && !release) return;
      if (logo) project.logo = logo;
      if (release) Object.assign(project, { url: release, action: 'View release', platform: 'Release' });
      const card = [...grid.children].find(element => element.dataset.repo === repo.name);
      if (card) card.outerHTML = renderProject(project);
    }));
  } catch {
    // Offline and GitHub rate-limit failures leave the complete published snapshot intact.
  }
}
updateProjects();
