#!/usr/bin/env node
'use strict';

/**
 * scripts/renumber-issues.js
 *
 * One-off for issue #218: Yeshua moves from Base 30 to Base 1 and the beginning elements shift
 * from bases 1–29 to bases 2–30. Base issues carry their number only in the title ("Base 5 — …";
 * bodies hold no `number`), so this rewrites the title prefix of those 30 issues and nothing else.
 * Bases 0 and 31–101 are untouched.
 *
 * Dry run unless you pass --apply. Each edit fires the Issue Event Sync workflow, so run it once,
 * then let the syncs finish (or run "Sync Issues to Data") before editing base issues again.
 *
 *   node scripts/renumber-issues.js [--apply]
 */

const { apiCall, fetchIssuesByLabel, sleep, OWNER, REPO } = require('./lib/gh');

const APPLY = process.argv.includes('--apply');
const newNumber = old => (old === 30 ? 1 : old >= 1 && old <= 29 ? old + 1 : old);

function main() {
  console.log(APPLY ? '*** APPLYING ***\n' : '*** DRY RUN — add --apply to write ***\n');
  const plan = [];
  const skipped = [];
  fetchIssuesByLabel('FOUNDATION BASE').forEach(issue => {
    const m = /^(\s*base\s+)(\d+)\b/i.exec(issue.title || '');
    if (!m) return skipped.push(`#${issue.number} "${issue.title}" — not a "Base <n>" title`);
    const old = Number(m[2]);
    const next = newNumber(old);
    if (next !== old) plan.push({ issue, old, next, title: issue.title.replace(m[0], `${m[1]}${next}`) });
  });

  const clashes = plan.map(p => p.next).filter((n, i, all) => all.indexOf(n) !== i);
  if (clashes.length) throw new Error(`two issues would both become Base ${clashes.join(', ')}; nothing changed`);
  if (plan.length !== 30) console.log(`Warning: expected 30 issues to renumber, found ${plan.length}.\n`);

  plan.sort((a, b) => a.old - b.old).forEach(p => console.log(`  #${String(p.issue.number).padEnd(4)} Base ${p.old} → Base ${p.next}   "${p.title.slice(0, 70)}"`));
  if (skipped.length) console.log('\nLeft alone:\n  ' + skipped.join('\n  '));
  if (!APPLY) return;

  plan.forEach(({ issue, title }) => {
    apiCall('PATCH', `/repos/${OWNER}/${REPO}/issues/${issue.number}`, { title });
    console.log(`  renamed #${issue.number}`);
    sleep(600);
  });
  console.log('\nDone. Run the "Sync Issues to Data" workflow to refresh the site.');
}

main();
