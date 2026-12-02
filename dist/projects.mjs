export const OWNER = 'pandaguin';
const HUB = `${OWNER}.github.io`;

export function projectRepositories(repositories) {
  return repositories.filter(repo => repo.owner?.login?.toLowerCase() === OWNER &&
    !repo.private && !repo.fork && repo.name.toLowerCase() !== HUB);
}

export async function fetchRepositories(request = fetch, headers = {}) {
  const repositories = [];
  for (let page = 1; ; page++) {
    const response = await request(`https://api.github.com/users/${OWNER}/repos?type=owner&sort=created&direction=asc&per_page=100&page=${page}`, {
      headers: { Accept: 'application/vnd.github+json', ...headers },
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('Invalid repository response');
    repositories.push(...batch);
    if (batch.length < 100) return projectRepositories(repositories);
  }
}

export function safeUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}

export function makeProject(repo, override = {}, snapshot = {}) {
  const published = safeUrl(override.url) || safeUrl(repo.homepage) ||
    (repo.has_pages ? `https://${OWNER}.github.io/${encodeURIComponent(repo.name)}/` : null) || safeUrl(snapshot.url);
  return {
    repo: repo.name,
    name: override.name || repo.name,
    description: override.description || repo.description || 'Explore this project on GitHub.',
    category: override.category || repo.language || 'Project',
    platform: override.platform || (published === snapshot.url && snapshot.platform === 'Release' ? 'Release' : published ? 'Web' : 'GitHub'),
    url: published,
    repository: `https://github.com/${OWNER}/${encodeURIComponent(repo.name)}`,
    action: override.action || (published === snapshot.url ? snapshot.action : null) || 'Open app',
    logo: override.logo || snapshot.logo || null,
    logoClass: override.logoClass || '',
    wordmark: override.wordmark || false
  };
}

export function chooseLogo(paths, repoName = '') {
  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const named = path => repoName && normalize(path.split('/').pop().replace(/\.[^.]+$/, '')) === normalize(repoName);
  const candidates = paths.filter(path => /\.(?:png|svg|webp|jpe?g)$/i.test(path) && (named(path) || /(?:^|\/)(?:[^/]*logo[^/]*|icon(?:-\d+)?|apple-touch-icon|favicon)\.(?:png|svg|webp|jpe?g)$/i.test(path)) &&
    !/(?:^|\/)(?:node_modules|vendor|\.git)\//i.test(path));
  const score = path => (named(path) || /logo/i.test(path) ? 0 : /icon-512/i.test(path) ? 1 : /apple-touch/i.test(path) ? 2 : /(?:^|\/)icon\./i.test(path) ? 3 : 4) + path.split('/').length / 100;
  return candidates.sort((a, b) => score(a) - score(b) || a.localeCompare(b))[0] || null;
}

export async function discoverLogo(repo, request = fetch, headers = {}) {
  if (!repo.default_branch || repo.size === 0) return null;
  try {
    const response = await request(`https://api.github.com/repos/${OWNER}/${encodeURIComponent(repo.name)}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`, {
      headers: { Accept: 'application/vnd.github+json', ...headers }, signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return null;
    const tree = await response.json();
    const path = chooseLogo((tree.tree || []).filter(file => file.type === 'blob').map(file => file.path), repo.name);
    return path ? `https://raw.githubusercontent.com/${OWNER}/${encodeURIComponent(repo.name)}/${encodeURIComponent(repo.default_branch)}/${path.split('/').map(encodeURIComponent).join('/')}` : null;
  } catch { return null; }
}

export async function discoverRelease(repo, request = fetch, headers = {}) {
  try {
    const response = await request(`https://api.github.com/repos/${OWNER}/${encodeURIComponent(repo.name)}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', ...headers }, signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return null;
    return safeUrl((await response.json()).html_url);
  } catch { return null; }
}

const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function renderProject(project) {
  const name = escape(project.name);
  const monogram = escape(project.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase());
  const logo = project.logo?.startsWith('assets/') ? project.logo : safeUrl(project.logo);
  const art = project.wordmark ? '<div class="u2-logo" role="img" aria-label="U2 Ranked wordmark">U2<span>/</span></div>' :
    `<div class="logo-wrap"><span class="monogram"${logo ? ' hidden' : ''} aria-hidden="true">${monogram}</span>${logo ? `<img class="project-logo ${escape(project.logoClass)}" src="${escape(logo)}" alt="${name} logo" width="72" height="72">` : ''}</div>`;
  const published = safeUrl(project.url);
  return `<article class="card" data-repo="${escape(project.repo)}">
  <div class="card-top">${art}<span class="category"><span>${escape(project.category)}</span><span>${escape(project.platform)}</span></span></div>
  <h3>${name}</h3><p>${escape(project.description)}</p>
  <div class="card-links">${published ? `<a class="primary-link" href="${escape(published)}">${escape(project.action)}</a>` : '<span class="unpublished">Not published yet</span>'}<a class="repo-link" href="${escape(safeUrl(project.repository) || '#')}" aria-label="${name} repository">Repository</a></div>
</article>`;
}
