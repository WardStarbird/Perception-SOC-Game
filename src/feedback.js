export const FEEDBACK_KINDS = ['Confusing', 'Bug', 'Idea', 'Enjoyed it'];
const ISSUES = 'https://github.com/WardStarbird/Perception-SOC-Game/issues/new';
const CONTEXT_FIELDS = ['version', 'platform', 'mode', 'difficulty', 'phase', 'time', 'state'];

export function createFeedbackReport(kind, message, context) {
  if (!FEEDBACK_KINDS.includes(kind)) throw new RangeError('Choose a feedback category.');
  if (typeof message !== 'string' || !message.trim() || message.length > 4000) throw new RangeError('Feedback must contain 1 to 4000 characters.');
  if (typeof context.version !== 'string' || !context.version || context.version.length > 64) throw new RangeError('A valid game version is required.');
  const details = CONTEXT_FIELDS.filter((key) => context[key] !== undefined)
    .map((key) => `- ${key}: ${String(context[key]).replace(/[\r\n]/g, ' ')}`);
  return `## Player feedback\n\n**Category:** ${kind}\n\n### What I noticed\n\n${message.trim()}\n\n### Game context\n\n${details.join('\n')}`;
}

export function createFeedbackIssue(kind, report, version) {
  if (!FEEDBACK_KINDS.includes(kind) || !report || !version) throw new RangeError('A feedback report and version are required.');
  const url = new URL(ISSUES);
  url.searchParams.set('template', 'player-feedback.md');
  url.searchParams.set('labels', 'feedback');
  url.searchParams.set('title', `[Playtest] ${kind} (v${version})`);
  url.searchParams.set('body', report);
  // Windows shell.openExternal limits URLs to 2081 characters.
  if (url.href.length <= 2000) return { url: url.href, requiresPaste: false };
  url.searchParams.set('body', `## Player feedback\n\nCategory: ${kind}\nVersion: ${version}\n\nThe full report is too long for a desktop link. Paste your copied report here before submitting.`);
  if (url.href.length > 2000) throw new RangeError('Feedback context is too long for a desktop link.');
  return { url: url.href, requiresPaste: true };
}
