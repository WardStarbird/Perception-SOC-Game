import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedbackReport, createFeedbackIssue } from '../src/feedback.js';

test('feedback includes the supplied game context but never unknown identity or device fields', () => {
  const report = createFeedbackReport('Confusing', 'I expected S to move backward.', {
    version: '0.2.1', platform: 'Browser', mode: 'mission', phase: '1 / 3',
    time: '00:20', state: 'running', tenant: 'DO-NOT-INCLUDE', userAgent: 'DO-NOT-INCLUDE',
  });
  assert.match(report, /I expected S/);
  assert.match(report, /version: 0\.2\.1/);
  assert.match(report, /phase: 1 \/ 3/);
  assert.doesNotMatch(report, /DO-NOT-INCLUDE|tenant|userAgent/);
});

test('short feedback is encoded completely into a reviewable GitHub draft', () => {
  const report = createFeedbackReport('Bug', 'Shield & Repair: what happened?\n<not HTML>', { version: '0.2.1' });
  const issue = createFeedbackIssue('Bug', report, '0.2.1');
  const url = new URL(issue.url);
  assert.equal(url.origin, 'https://github.com');
  assert.equal(url.searchParams.get('body'), report);
  assert.equal(url.searchParams.get('labels'), 'feedback');
  assert.equal(issue.requiresPaste, false);
  assert.ok(issue.url.length <= 2000);
});

test('long Unicode feedback preserves the full copyable report and explicitly requires paste', () => {
  const report = createFeedbackReport('Idea', '界'.repeat(1000), { version: '0.2.1' });
  const issue = createFeedbackIssue('Idea', report, '0.2.1');
  assert.equal(issue.requiresPaste, true);
  assert.ok(issue.url.length <= 2000);
  assert.match(new URL(issue.url).searchParams.get('body'), /Paste your copied report/);
  assert.ok(report.includes('界'.repeat(1000)));
});

test('empty or excessive feedback cannot create a success-shaped report', () => {
  assert.throws(() => createFeedbackReport('Bug', '  ', { version: '0.2.1' }), RangeError);
  assert.throws(() => createFeedbackReport('Bug', 'x'.repeat(4001), { version: '0.2.1' }), RangeError);
});
