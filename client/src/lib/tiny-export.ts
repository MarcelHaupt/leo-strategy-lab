import type { SessionState, CrispKey } from './types';
import { PRINCIPLES_BY_ID } from './playbook';
import { downloadFile } from './export';
import { tr, dateLocale } from './i18n';
import { tinyTrends } from './trend-context';
import { TREND_DOMAINS, formatSourceDate } from './trends';
import {
  TINY_GOALS,
  CRISP_META,
  problemSentence,
  activePrinciples,
  tinyHooks,
  tinyFormats,
  crispDrafts,
  next72Draft,
  topicOf,
  whyChain,
  hmwDraft,
} from './tiny-engine';

/** Was im Paper landet: eigener Text, sonst Leos Entwurf */
export function resolvedCrisp(s: SessionState): Record<CrispKey, string> {
  const drafts = crispDrafts(s.tiny, s.projectName);
  const out = {} as Record<CrispKey, string>;
  (Object.keys(CRISP_META) as CrispKey[]).forEach((k) => {
    out[k] = s.tiny.crisp[k].trim() || drafts[k];
  });
  return out;
}

export function paperHooks(s: SessionState) {
  const all = tinyHooks(s.tiny, s.projectName);
  const passed = all.filter((h) => s.tiny.passedHooks.includes(h.principleId));
  return passed.length > 0 ? passed : all;
}

export function tinyToMarkdown(s: SessionState): string {
  const t = s.tiny;
  const crisp = resolvedCrisp(s);
  const hooks = paperHooks(s);
  const formats = tinyFormats(t);
  const principles = activePrinciples(t);
  const date = new Date().toLocaleDateString(dateLocale());
  const L: string[] = [];

  L.push(`# Strategy Paper — ${s.projectName || topicOf(t)}`);
  L.push(`**Tiny Framework** · ${s.clientName || '—'} · ${date}`);
  L.push('');
  L.push(`**${tr('Ziel', 'Goal')}:** ${t.goal ? TINY_GOALS[t.goal].label : '—'}  `);
  L.push(`**${tr('Plattform', 'Platform')}:** ${t.platforms.join(', ') || '—'}  `);
  L.push(`**${tr('Für wen', 'For whom')}:** ${t.audience || '—'}  `);
  L.push(`**${tr('Grenze', 'Constraint')}:** ${t.constraint || '—'}`);
  L.push('');
  L.push('## Problem');
  L.push(problemSentence(t) || '—');
  if (t.problemType) L.push(`_${tr('Problemtyp', 'Problem type')}: ${t.problemType}_`);
  const chain = whyChain(t);
  if (chain.length) {
    L.push('');
    chain.forEach((w, i) => L.push(`${i + 2}. ${tr('Warum', 'Why')}: ${w}  `));
  }
  L.push('');
  const hmw = t.hmw.trim() || hmwDraft(t, s.projectName);
  if (hmw) {
    L.push(tr('## Auftrag', '## The brief'));
    L.push(hmw);
    L.push('');
  }
  if (t.shiftNow.trim() || t.shiftNext.trim()) {
    L.push('## Shift');
    L.push(`**${tr('Heute glauben sie', 'Today they believe')}:** ${t.shiftNow.trim() || '—'}  `);
    L.push(`**${tr('Danach sollen sie glauben', 'Afterwards they should believe')}:** ${t.shiftNext.trim() || '—'}  `);
    if (t.shiftAction.trim()) L.push(`**${tr('Handlung', 'Action')}:** ${t.shiftAction.trim()}  `);
    if (t.shiftOneThing.trim()) L.push(`**${tr('Der eine Satz', 'The one sentence')}:** ${t.shiftOneThing.trim()}`);
    L.push('');
  }
  L.push(tr('## Playbook-Leitplanken', '## Playbook Guardrails'));
  principles.forEach((id) => {
    const p = PRINCIPLES_BY_ID[id];
    if (p) L.push(`- **${p.id} ${p.name}** — ${p.leosCheck}`);
  });
  L.push('');
  L.push('## Hooks');
  hooks.forEach((h, i) => {
    L.push(`${i + 1}. **${h.hook}**  `);
    L.push(`   ${h.emotion} · ${h.mechanic} · _${h.principleId}_`);
  });
  L.push('');
  L.push(tr('## Format-Mechanik', '## Format Mechanics'));
  formats.forEach((f) => {
    L.push(`### ${f.name}`);
    L.push(f.mechanic);
    L.push(`- ${tr('Rhythmus', 'Rhythm')}: ${f.cadence}`);
    L.push(`- Reason to return: ${f.reasonToReturn}`);
    L.push(`- ${tr('Prinzipien', 'Principles')}: ${f.principles.join(', ')}`);
    L.push('');
  });
  const trends = tinyTrends(t, 3);
  if (trends.length > 0) {
    L.push(tr('## Trend-Kontext', '## Trend Context'));
    trends.forEach(({ signal: sig }) => {
      L.push(`- **${sig.title}** (${TREND_DOMAINS[sig.domain]}): ${sig.move} _${tr('Quelle', 'Source')}: [${sig.sources[0].label}](${sig.sources[0].url}), ${formatSourceDate(sig.sources[0].date)}_`);
    });
    L.push('');
  }
  L.push('## Mini-CRISP');
  (Object.keys(CRISP_META) as CrispKey[]).forEach((k) => {
    if (k === 'p' && !crisp.p.trim()) return;
    L.push(`**${CRISP_META[k].letter} — ${CRISP_META[k].name}**`);
    L.push(crisp[k]);
    L.push('');
  });
  L.push('## Next 72 Hours');
  L.push(t.next72.trim() || next72Draft(t, s.projectName));
  L.push('');
  L.push('---');
  L.push('_LEO Strategy Lab · Tiny Framework_');
  return L.join('\n');
}

const slugOf = (s: SessionState) =>
  (s.projectName || s.tiny.topic || 'tiny')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'tiny';

export function exportTinyMarkdown(s: SessionState) {
  downloadFile(`leo-strategy-paper-${slugOf(s)}.md`, tinyToMarkdown(s), 'text/markdown;charset=utf-8');
}

export function exportTinyJSON(s: SessionState) {
  const payload = {
    clientName: s.clientName,
    projectName: s.projectName,
    exportedAt: new Date().toISOString(),
    tiny: s.tiny,
  };
  downloadFile(`leo-strategy-paper-${slugOf(s)}.json`, JSON.stringify(payload, null, 2), 'application/json');
}
