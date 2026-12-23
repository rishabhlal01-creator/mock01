import { app } from '../config/app';
import type { Question } from '../engine/types';

/**
 * Link to a new GitHub issue, filled in with the question's details, so a
 * student can report a wrong answer or a confusing question in one click.
 */
export function reportQuestionUrl(q: Question, examName: string, repo = app.issuesRepo): string {
  const options = q.options
    .map((o, i) => `${String.fromCharCode(65 + i)}. ${o}${i === q.answer ? '  ← marked correct' : ''}`)
    .join('\n');
  const body = [
    `**Question ID:** \`${q.id}\``,
    `**Exam:** ${examName} · ${q.section} · ${q.topic}`,
    '',
    '**Question**',
    '```',
    q.question,
    '```',
    '**Options**',
    '```',
    options,
    '```',
    '**What is wrong?**',
    '<!-- e.g. the correct answer is C because … -->',
    '',
  ].join('\n');
  const params = new URLSearchParams({ title: `Question report: ${q.id}`, body });
  return `https://github.com/${repo}/issues/new?${params}`;
}
