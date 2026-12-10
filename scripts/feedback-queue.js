import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const MARKER = '<!-- glasshouse-feedback-queue -->';
const QUEUE_LABEL = 'feedback-queue';
const TITLE = 'Feedback inbox and action queue';
const LABELS = [
  ['feedback', '62ddf3', 'Player reports and ideas'],
  [QUEUE_LABEL, '17354a', 'Managed daily feedback inbox; not a player report'],
  ['triaged', 'd4c5f9', 'Reviewed; decision recorded in comments'],
  ['planned', 'ffcc7b', 'Accepted for a future update'],
  ['in-progress', '62ddf3', 'Implementation underway'],
];

function labelNames(issue) {
  return new Set(issue.labels.map((label) => typeof label === 'string' ? label : label.name));
}

function escapeTitle(title) {
  const normalized = title.replace(/\s+/g, ' ');
  return normalized.slice(0, 120).replace(/[\\`*_[\]<>#!|]/g, '\\$&')
    .replace(/&/g, '&amp;').replace(/@/g, '&#64;') + (normalized.length > 120 ? '...' : '');
}

export function formatFeedbackQueue(issues, repository, now = new Date()) {
  const timestamp = now.toISOString();
  const cutoff = new Date(now.getTime() - 14 * 86400000);
  const sections = [
    { title: 'Needs review', query: 'is:open -label:triaged -label:planned -label:in-progress', issues: [] },
    { title: 'Planned features and updates', query: 'is:open label:planned -label:in-progress', issues: [] },
    { title: 'In progress', query: 'is:open label:in-progress', issues: [] },
    { title: 'Reviewed / not yet committed', query: 'is:open label:triaged -label:planned -label:in-progress', issues: [] },
    { title: 'Recently closed', query: `is:closed closed:>=${cutoff.toISOString()}`, issues: [] },
  ];
  for (const issue of issues) {
    const labels = labelNames(issue);
    if (issue.pull_request || !labels.has('feedback') || labels.has(QUEUE_LABEL)) continue;
    let index;
    if (issue.state === 'closed') {
      const closed = Date.parse(issue.closed_at);
      if (!Number.isFinite(closed)) throw new Error(`Issue #${issue.number} has no valid closure time.`);
      if (closed < cutoff.getTime()) continue;
      index = 4;
    } else {
      index = labels.has('in-progress') ? 2 : labels.has('planned') ? 1 : labels.has('triaged') ? 3 : 0;
    }
    sections[index].issues.push(issue);
  }
  const lines = [
    MARKER, '# Your feedback becomes the next release', '',
    `Last refreshed: **${timestamp}**. Scheduled daily at **17:15 UTC**, and when feedback changes.`, '',
    '**Maintainers:** review new reports daily. Classify, record a decision, then move accepted work to Planned and In progress. Close reports with an outcome and release link when applicable.', '',
    'This is an automated index, not an AI decision or a promise to ship every suggestion. Update labels and decisions on the source issues; this generated body is replaced. Comments are preserved.', '',
    `[Send feedback](https://github.com/${repository}/issues/new?template=player-feedback.md) / [Daily review guide](https://github.com/${repository}/blob/main/docs/FEEDBACK.md)`, '',
  ];
  for (const section of sections) {
    const query = new URLSearchParams({ q: `is:issue label:feedback ${section.query}` });
    lines.push(`## ${section.title} (${section.issues.length})`, '');
    const sorted = section.issues.toSorted((a, b) => a.number - b.number);
    for (const issue of sorted.slice(0, 15)) {
      lines.push(`- [#${issue.number}: ${escapeTitle(issue.title)}](https://github.com/${repository}/issues/${issue.number})`);
    }
    if (!sorted.length) lines.push('No reports in this section.');
    if (sorted.length > 15) lines.push('', `Showing 15 of ${sorted.length}; use the complete list below.`);
    lines.push('', `[View complete list](https://github.com/${repository}/issues?${query})`, '');
  }
  return lines.join('\n');
}

async function allPages(request, path) {
  const all = [];
  for (let page = 1; ; page++) {
    const items = await request(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    all.push(...items);
    if (items.length < 100) return all;
  }
}

export async function refreshFeedbackQueue(repository, request, now = new Date()) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('A valid GITHUB_REPOSITORY is required.');
  const root = `/repos/${repository}`;
  const labels = new Set((await allPages(request, `${root}/labels`)).map((label) => label.name));
  for (const [name, color, description] of LABELS) {
    if (!labels.has(name)) await request(`${root}/labels`, 'POST', { name, color, description });
  }
  const queues = (await allPages(request, `${root}/issues?state=open&labels=${QUEUE_LABEL}`))
    .filter((issue) => !issue.pull_request);
  if (queues.length > 1 || (queues.length === 1 && !queues[0].body?.startsWith(MARKER))) {
    throw new Error('The feedback-queue label must identify at most one managed inbox. No issue was overwritten.');
  }
  const issues = await allPages(request, `${root}/issues?state=all&labels=feedback&sort=created&direction=asc`);
  const body = formatFeedbackQueue(issues, repository, now);
  const queue = queues[0]
    ? await request(`${root}/issues/${queues[0].number}`, 'PATCH', { body })
    : await request(`${root}/issues`, 'POST', { title: TITLE, body, labels: [QUEUE_LABEL] });
  return queue.html_url;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const token = process.env.GH_TOKEN;
  if (!token) throw new Error('GH_TOKEN is required to refresh the feedback queue.');
  const request = async (path, method = 'GET', body) => {
    const response = await fetch(`https://api.github.com${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`GitHub ${method} ${path} failed: HTTP ${response.status} ${response.statusText}`);
    return response.json();
  };
  console.log(await refreshFeedbackQueue(process.env.GITHUB_REPOSITORY, request));
}
