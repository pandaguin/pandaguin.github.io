import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRepositories, fetchRepositories, makeProject, chooseLogo, discoverLogo, discoverRelease, renderProject } from '../dist/projects.mjs';

const repo = (name, extra = {}) => ({ name, owner: { login: 'pandaguin' }, private: false, fork: false, ...extra });
test('discovers a newly public project without adding it to a manual list', () => {
  const list = projectRepositories([repo('NewApp', { description: 'A new idea', has_pages: true }), repo('pandaguin.github.io'), repo('PrivateApp', { private: true }), repo('Fork', { fork: true }), repo('OtherOwner', { owner: { login: 'other' } })]);
  assert.equal(list.length, 1);
  const project = makeProject(list[0]);
  assert.equal(project.description, 'A new idea');
  assert.equal(project.url, 'https://pandaguin.github.io/NewApp/');
  assert.match(renderProject(project), /NewApp repository/);
});
test('supports homepage links and repositories without a published app', () => {
  assert.equal(makeProject(repo('NewApp', { homepage: 'https://example.com/tool', has_pages: true })).url, 'https://example.com/tool');
  const html = renderProject(makeProject(repo('NewApp')));
  assert.match(html, /Not published yet/);
  assert.doesNotMatch(html, /class="primary-link"/);
});
test('private-to-public repositories are included; mixed-case owners are recognized', () => {
  assert.equal(projectRepositories([repo('PublicNow', { owner: { login: 'PandaGuin' } })]).length, 1);
});
test('fetches all pages rather than silently dropping repositories after 100', async () => {
  const calls = [];
  const list = await fetchRepositories(async url => {
    calls.push(url);
    return { ok: true, json: async () => calls.length === 1 ? Array.from({ length: 100 }, (_, i) => repo(`App${i}`)) : [repo('LastApp')] };
  });
  assert.equal(list.length, 101);
  assert.match(calls[1], /page=2$/);
});
test('failed or partial GitHub responses are rejected, preserving the published fallback', async () => {
  let page = 0;
  await assert.rejects(fetchRepositories(async () => ++page === 1 ? { ok: true, json: async () => Array.from({length: 100}, (_, i) => repo(`App${i}`)) } : {ok: false, status: 403}), /403/);
});
test('uses repository artwork when available and handles missing artwork', async () => {
  assert.equal(chooseLogo(['vendor/logo.png','icons/favicon.svg','public/logo.svg']), 'public/logo.svg');
  assert.equal(chooseLogo(['resources/NewApp.png','favicon.svg'], 'NewApp'), 'resources/NewApp.png');
  const logo = await discoverLogo(repo('NewApp', {default_branch:'main',size:1}), async () => ({ok:true,json:async()=>({tree:[{type:'blob',path:'public/logo.svg'}]})}));
  assert.equal(logo, 'https://raw.githubusercontent.com/pandaguin/NewApp/main/public/logo.svg');
  assert.equal(await discoverLogo(repo('Empty', {size:0})), null);
  assert.match(renderProject(makeProject(repo('NewApp'))), /class="monogram"/);
});
test('finds a native download release and preserves it from the published snapshot', async () => {
  const url = await discoverRelease(repo('NewApp'), async () => ({ok:true,json:async()=>({html_url:'https://github.com/pandaguin/NewApp/releases/tag/v1'})}));
  const project = makeProject(repo('NewApp'), {}, {url, action:'View release',platform:'Release'});
  assert.equal(project.url, url);
  assert.equal(project.action, 'View release');
  assert.equal(project.platform, 'Release');
  assert.equal(await discoverRelease(repo('NewApp'), async () => ({ok:false})), null);
});
test('escapes repository text and rejects script URLs', () => {
  const project = makeProject(repo('<img src=x>', {description:'<script>bad()</script>',homepage:'javascript:alert(1)'}));
  const html = renderProject(project);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>|href="javascript:/);
  assert.equal(project.url, null);
});
test('keeps category and platform in separate spans', () => {
  const html = renderProject(makeProject(repo('MoneyFeel'), {category:'Purchasing power',platform:'Web'}));
  assert.match(html, /<span>Purchasing power<\/span><span>Web<\/span>/);
});
