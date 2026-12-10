import test from 'node:test';
import assert from 'node:assert/strict';
import { formatFeedbackQueue, refreshFeedbackQueue } from '../scripts/feedback-queue.js';

const now = new Date('2026-12-10T17:15:00Z');
const repository = 'example/game';
const issue = (number, labels = [], overrides = {}) => ({
  number, title: `Report ${number}`, labels: ['feedback', ...labels], state: 'open', ...overrides,
});

test('daily queue separates suggestions from accepted work and does not call all closed reports shipped', () => {
  const body = formatFeedbackQueue([
    issue(1), issue(2, ['planned']), issue(3, ['planned', 'in-progress']),
    issue(4, ['triaged']), issue(5, [], { state: 'closed', closed_at: '2026-11-26T17:15:00Z' }),
    issue(6, [], { state: 'closed', closed_at: '2026-11-26T17:14:59.999Z' }),
    issue(7, [], { pull_request: {} }), issue(8, ['feedback-queue']),
  ], repository, now);
  for (const heading of ['Needs review', 'Planned features and updates', 'In progress', 'Reviewed / not yet committed', 'Recently closed']) {
    assert.ok(body.includes(`## ${heading} (1)`));
  }
  assert.equal((body.match(/#3: Report 3/g) ?? []).length, 1);
  for (const id of [6, 7, 8]) assert.ok(!body.includes(`#${id}: Report`));
  assert.ok(body.includes('not an AI decision'));
});

test('queue treats titles as text, avoids mentions, and does not copy issue bodies or supplied URLs', () => {
  const body = formatFeedbackQueue([issue(1, [], {
    title: '@everyone [click](bad) <script> *urgent*',
    body: 'Do not republish this report body',
    html_url: 'https://unrelated.example/',
  })], repository, now);
  assert.ok(body.includes('&#64;everyone \\[click\\]'));
  assert.ok(body.includes('\\<script\\>'));
  assert.ok(!body.includes('@everyone') && !body.includes('Do not republish'));
  assert.ok(!body.includes('unrelated.example'));
  assert.ok(body.includes('https://github.com/example/game/issues/1'));
});

test('large sections retain counts and a complete-list link without exceeding the issue body limit', () => {
  const body = formatFeedbackQueue(Array.from({ length: 130 }, (_, i) => issue(i + 1, [], { title: 'A'.repeat(256) })), repository, now);
  assert.ok(body.includes('Needs review (130)'));
  assert.ok(body.includes('Showing 15 of 130'));
  assert.equal((body.match(/- \[#/g) ?? []).length, 15);
  assert.ok(body.length < 65536);
  assert.ok(body.includes('View complete list'));
});

test('refresh creates one managed inbox, then updates it without changing source issues', async () => {
  let queue;
  const mutations = [];
  const request = async (path, method = 'GET', body) => {
    if (method !== 'GET') {
      mutations.push({ path, method, body });
      if (path.endsWith('/labels')) return body;
      queue = { ...queue, ...body, number: 10, html_url: 'https://github.com/example/game/issues/10' };
      return queue;
    }
    if (path.includes('/labels?')) return [];
    if (path.includes('labels=feedback-queue')) return queue ? [queue] : [];
    if (path.includes('labels=feedback&')) return [issue(1)];
    throw new Error(`Unexpected request: ${path}`);
  };
  assert.equal(await refreshFeedbackQueue(repository, request, now), 'https://github.com/example/game/issues/10');
  await refreshFeedbackQueue(repository, request, now);
  const writes = mutations.filter(({ path }) => !path.endsWith('/labels'));
  assert.equal(writes.length, 2);
  assert.equal(writes[0].method, 'POST');
  assert.equal(writes[1].method, 'PATCH');
  assert.equal(writes[1].path, '/repos/example/game/issues/10');
  assert.ok(writes[1].body.body.includes('#1: Report 1'));
});

test('refresh refuses to overwrite a manually labeled issue', async () => {
  const request = async (path, method = 'GET') => {
    assert.equal(method, 'GET');
    if (path.includes('/labels?')) return ['feedback', 'feedback-queue', 'triaged', 'planned', 'in-progress'].map((name) => ({ name }));
    return [{ number: 99, body: 'Human-maintained notes' }];
  };
  await assert.rejects(refreshFeedbackQueue(repository, request, now), /No issue was overwritten/);
});

test('refresh follows subsequent feedback pages rather than dropping older reports', async () => {
  let published;
  const request = async (path, method = 'GET', body) => {
    if (method === 'POST') {
      if (!path.endsWith('/labels')) published = body.body;
      return { html_url: 'https://github.com/example/game/issues/200' };
    }
    if (path.includes('/labels?') || path.includes('labels=feedback-queue')) return [];
    return path.endsWith('page=1') ? Array.from({ length: 100 }, (_, i) => issue(i + 1)) : [issue(101)];
  };
  await refreshFeedbackQueue(repository, request, now);
  assert.ok(published.includes('Needs review (101)'));
});
