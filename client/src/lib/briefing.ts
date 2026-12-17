// Kreativ-Briefing: optionaler Schritt nach dem Strategiepapier.
// Holt alles, was die Strategie schon weiß, und fragt nur, was fehlt (sechs Fragen).
// Ergebnis: eine Seite für Fotografin, Texter oder Agentur.

import type { SessionState, LeoCommentItem, BriefingAnswers } from './types';
export type { BriefingAnswers } from './types';
export { emptyBriefing } from './session-store';
import { tr, dateLocale } from './i18n';
import { compressPersona, deriveHooks, formatRecommendations, risks } from './leo-engine';
import { sessionTrends } from './trend-context';
import { PRINCIPLES_BY_ID } from './playbook';
import { toMarkdown, downloadFile } from './export';


export type BriefingField = {
  id: keyof BriefingAnswers;
  label: string;
  placeholder: string;
  multiline: boolean;
};

export type BriefingQuestion = { number: string; title: string; hint: string; fields: BriefingField[] };

/** Die sechs Fragen. Nur das, was in der Strategie nicht steht. */
export function briefingQuestions(): BriefingQuestion[] {
  return [
    {
      number: '01',
      title: tr('Warum soll man euch das glauben?', 'Why should people believe you?'),
      hint: tr('Zwei, drei Belege. Zahlen, Erlebnisse, Dinge, die man zeigen kann. Eine Zeile pro Beleg.', 'Two or three pieces of proof. Numbers, experiences, things you can show. One line each.'),
      fields: [
        {
          id: 'proof',
          label: tr('Belege', 'Proof'),
          placeholder: tr('z.B. Die Hälfte der Erwachsenengruppe hat nach über zehn Jahren Pause wieder angefangen.', 'e.g. Half of the adult group started again after more than ten years off.'),
          multiline: true,
        },
      ],
    },
    {
      number: '02',
      title: tr('Was genau soll geliefert werden?', 'What exactly should be delivered?'),
      hint: tr('Formate, Anzahl, Länge. So konkret, dass man es abhaken kann.', 'Formats, number, length. Concrete enough to tick off.'),
      fields: [
        {
          id: 'deliverables',
          label: tr('Lieferumfang', 'Deliverables'),
          placeholder: tr('z.B. 3 Reels (30–45 Sek.), 1 Story-Serie mit 5 Folgen, 12 Fotos, 1 Plakat A2', 'e.g. 3 Reels (30–45 sec), 1 story series with 5 episodes, 12 photos, 1 A2 poster'),
          multiline: true,
        },
      ],
    },
    {
      number: '03',
      title: tr('Was muss rein, was darf auf keinen Fall passieren?', 'What has to be in, what must not happen?'),
      hint: tr('Logo, Claim, Rechtliches. Und die Dinge, bei denen ihr sofort Nein sagen würdet.', 'Logo, claim, legal. And the things you would say no to straight away.'),
      fields: [
        { id: 'must', label: tr('Pflicht', 'Must have'), placeholder: tr('z.B. Vereinslogo, Link zur Buchung, echte Mitglieder statt Models', 'e.g. club logo, booking link, real members instead of models'), multiline: true },
        { id: 'nogo', label: tr('Tabu', 'No-go'), placeholder: tr('z.B. keine Vorher-nachher-Körper, keine Aggro-Musik', 'e.g. no before-and-after bodies, no aggressive music'), multiline: true },
      ],
    },
    {
      number: '04',
      title: tr('Budget und Termin', 'Budget and deadline'),
      hint: tr('Auch eine Spanne hilft. Ohne Budget kann niemand sagen, ob der Umfang realistisch ist.', 'A range helps too. Without a budget nobody can say whether the scope is realistic.'),
      fields: [
        { id: 'budget', label: tr('Budget', 'Budget'), placeholder: tr('z.B. 2.500 €', 'e.g. €2,500'), multiline: false },
        { id: 'deadline', label: tr('Termin', 'Deadline'), placeholder: tr('z.B. Start am 7. Januar', 'e.g. launch on 7 January'), multiline: false },
      ],
    },
    {
      number: '05',
      title: tr('Woran merkt ihr, dass es gewirkt hat?', 'How will you know it worked?'),
      hint: tr('Eine Zahl, die ihr wirklich zählt. Buchungen, Anfragen, Anmeldungen.', 'One number you actually count. Bookings, enquiries, sign-ups.'),
      fields: [
        { id: 'success', label: tr('Erfolg', 'Success'), placeholder: tr('z.B. 20 Buchungen für das Probetraining bis Ende Februar', 'e.g. 20 trial session bookings by the end of February'), multiline: false },
      ],
    },
    {
      number: '06',
      title: tr('Wer gibt frei, und was braucht diese Person, um Ja zu sagen?', 'Who signs off, and what does that person need to say yes?'),
      hint: tr('Die meisten Ideen sterben in Meetings, in denen die Macher nicht dabei sind (IAA Singapore / TAGR 2026). Also lieber vorher wissen, wer entscheidet.', 'Most ideas die in meetings the makers never attend (IAA Singapore / TAGR 2026). So know beforehand who decides.'),
      fields: [
        { id: 'approver', label: tr('Wer gibt frei', 'Who signs off'), placeholder: tr('z.B. Abteilungsvorstand', 'e.g. the department board'), multiline: false },
        { id: 'approverNeeds', label: tr('Was braucht diese Person?', 'What does that person need?'), placeholder: tr('z.B. die Zahl der Probetrainings vorher und nachher', 'e.g. the number of trial sessions before and after'), multiline: true },
      ],
    },
  ];
}

// ───────────── Leos Prüfungen ─────────────

const VAGUE_ACTION = [
  'bewusstsein', 'wahrnehmung', 'aufmerksamkeit', 'sichtbarkeit', 'image', 'kennen', 'kennenlernen', 'verstehen', 'fühlen', 'begeistern', 'vertrauen',
  'awareness', 'perception', 'attention', 'visibility', 'know', 'understand', 'feel', 'trust', 'inspire',
];
const VIEW_WORDS = ['view', 'aufruf', 'reichweite', 'impression', 'reach', 'like', 'follower'];

function words(t: string): number {
  return t.trim().split(/\s+/).filter(Boolean).length;
}
function sentences(t: string): number {
  return t.split(/[.!?]+/).map((x) => x.trim()).filter((x) => x.length > 2).length;
}
/** Erste Zahl als Betrag: „2.500 €“, „2500“, „2,5k“, „€2,500“ */
export function parseBudget(t: string): number | null {
  const s = t.toLowerCase().replace(/\s/g, '');
  const m = s.match(/(\d+(?:[.,]\d+)*)(k|tsd|tausend)?/);
  if (!m) return null;
  let raw = m[1];
  // Tausenderpunkte oder -kommas (2.500 / 2,500) entfernen, Dezimalkomma (2,5k) behalten
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) raw = raw.replace(/[.,]/g, '');
  else raw = raw.replace(',', '.');
  let n = parseFloat(raw);
  if (Number.isNaN(n)) return null;
  if (m[2]) n *= 1000;
  return n;
}
/** Grobe Stückzahl aus dem Lieferumfang: Summe der Zahlen, Sekunden und Maße ausgenommen */
export function countPieces(t: string): number {
  const cleaned = t
    .replace(/\(\s*[^)]*\)/g, ' ') // Klammern wie (30–45 Sek.)
    .replace(/\b[a-z]\d\b/gi, ' ') // A2, A4
    .replace(/\d+\s*(sek|sec|s\b|min|%|€|euro)/gi, ' ');
  const nums = cleaned.match(/\d+/g) ?? [];
  return nums.map(Number).filter((n) => n > 0 && n < 200).reduce((a, b) => a + b, 0);
}

export function briefingChecks(s: SessionState, b: BriefingAnswers): LeoCommentItem[] {
  const out: LeoCommentItem[] = [];
  const brief = s.modules.brief?.answers ?? {};
  const oneThing = ((brief.brief_one_thing as string) ?? '').trim();
  const action = ((brief.brief_action as string) ?? '').trim();

  // 1. Die eine Botschaft
  if (!oneThing) {
    out.push({ tone: 'flag', text: tr('Es fehlt der eine Satz, der hängen bleiben soll. Ohne ihn baut jede Kreation ihre eigene Botschaft. Hol ihn im Modul „Brief“ nach.', 'The one sentence that should stick is missing. Without it, every creative builds its own message. Add it in the “Brief” module.') });
  } else if (sentences(oneThing) > 1 || words(oneThing) > 14) {
    out.push({ tone: 'question', text: tr(`Die Botschaft hat ${words(oneThing)} Wörter. Passt sie in einen Atemzug? Wenn nicht, ist es noch keine Botschaft, sondern eine Liste.`, `The message has ${words(oneThing)} words. Does it fit into one breath? If not, it is still a list, not a message.`) });
  } else {
    out.push({ tone: 'praise', text: tr('Die Botschaft ist ein Satz. Daran kann man jede Idee messen.', 'The message is one sentence. Every idea can be measured against it.') });
  }

  // 2. Handlung statt Gefühl
  const actionLc = action.toLowerCase();
  if (!action) {
    out.push({ tone: 'flag', text: tr('Was sollen die Leute am Ende tun? Ohne Handlung weiß die Kreation nicht, wohin der letzte Moment führt.', 'What should people do in the end? Without an action, the creative does not know where the last moment leads.') });
  } else if (VAGUE_ACTION.some((w) => new RegExp(`(^|[^a-zäöüß])${w}`).test(actionLc))) {
    out.push({ tone: 'question', text: tr(`„${action}“ ist ein Gefühl, keine Handlung. Was macht jemand mit seinen Händen, wenn es gewirkt hat? Buchen, anrufen, vorbeikommen?`, `“${action}” is a feeling, not an action. What does someone do with their hands when it has worked? Book, call, come by?`) });
  }

  // 3. Umfang und Budget
  const pieces = countPieces(b.deliverables);
  const budget = parseBudget(b.budget);
  if (b.deliverables.trim() && !b.budget.trim()) {
    out.push({ tone: 'idea', text: tr('Der Lieferumfang steht, das Budget fehlt. Eine Spanne reicht, damit die Kreation weiß, ob sie mit Handy oder mit Team plant.', 'The deliverables are set, the budget is missing. A range is enough for the creative to know whether to plan with a phone or a team.') });
  } else if (budget !== null && pieces > 0 && budget / pieces < 100) {
    const per = Math.round(budget / pieces);
    out.push({ tone: 'flag', text: tr(`Rund ${pieces} Teile für ${budget.toLocaleString('de-DE')} €, das sind etwa ${per} € pro Stück. Entweder weniger Teile oder mehr Budget. Sonst wird es auf allen Seiten unzufrieden.`, `Around ${pieces} pieces for €${budget.toLocaleString('en-GB')}, that is about €${per} each. Either fewer pieces or more budget, or nobody will be happy.`) });
  }

  // 4. Wer entscheidet
  if (!b.approver.trim()) {
    out.push({ tone: 'question', text: tr('Wer sagt am Ende Ja? Wenn das niemand im Briefing weiß, entscheidet es jemand in einem Meeting, in dem ihr nicht sitzt.', 'Who says yes in the end? If nobody in the brief knows, someone decides it in a meeting you are not in.') });
  } else if (!b.approverNeeds.trim()) {
    out.push({ tone: 'idea', text: tr(`${b.approver.trim()} gibt frei. Was braucht diese Person, um Ja zu sagen? Das Argument muss auch funktionieren, wenn ihr nicht im Raum seid.`, `${b.approver.trim()} signs off. What does that person need to say yes? The argument has to work when you are not in the room.`) });
  }

  // Hinweis zur Erfolgsmessung
  const succ = b.success.toLowerCase();
  if (succ && VIEW_WORDS.some((w) => succ.includes(w))) {
    out.push({ tone: 'idea', text: tr('Views und Reichweite sagen 2027 wenig: YouTube, Instagram und Facebook zählen seit 2026 anders (Metricool 2027). Besser eine Handlung zählen: Buchungen, Anfragen, Speicherungen.', 'Views and reach say little in 2027: YouTube, Instagram and Facebook count differently since 2026 (Metricool 2027). Better count an action: bookings, enquiries, saves.') });
  }

  return out;
}

// ───────────── Das Dokument ─────────────

export type BriefingSection = {
  number: string;
  title: string;
  paras?: string[];
  bullets?: string[];
  shift?: { now: string; next: string; action: string };
  emphasis?: string;
  /** Feld fehlt noch: Platzhalter statt Inhalt */
  missing?: boolean;
};

export type BriefingDoc = { title: string; meta: string[]; sections: BriefingSection[] };

const lines = (t: string) =>
  t
    .split(/\n|;\s*/)
    .map((x) => x.replace(/^[-–•*]\s*/, '').trim())
    .filter(Boolean);

const firstSentence = (t: string) => {
  const m = t.trim().split('\n')[0].match(/^.*?[.!?](?=\s|$)/);
  const s = m ? m[0] : t.trim().split('\n')[0];
  return s.length > 220 ? s.slice(0, 217) + '…' : s;
};
const dash = (t: string) => (t.trim() && t.trim() !== '—' ? t.trim() : '');
const stripVia = (label: string) => label.replace(/\s*\(via The Trend File 2027\)\s*/, '').replace(/\s*\([^)]*\)\s*$/, '');
const publisher = (label: string) => stripVia(label).split(/[\s:]/)[0];

export function buildBriefing(s: SessionState, b: BriefingAnswers): BriefingDoc {
  const p = compressPersona(s);
  const brief = s.modules.brief?.answers ?? {};
  const deep = s.modules.deepdive?.answers ?? {};
  const hooks = deriveHooks(s);
  const formats = formatRecommendations(s);
  const r = risks(s);
  const trend = sessionTrends(s, 1)[0];
  const todo = tr('noch offen', 'still open');
  const sections: BriefingSection[] = [];

  // 1. Problem
  const purpose = firstSentence((brief.brief_purpose as string) ?? '');
  const problem = p.shift.now
    ? tr(
        `Die Zielgruppe glaubt heute: „${p.shift.now}“. Solange das so bleibt, passiert nicht, was passieren soll${p.shift.action ? `: ${p.shift.action}` : ''}.`,
        `The audience believes today: “${p.shift.now}”. As long as that stays, what should happen will not happen${p.shift.action ? `: ${p.shift.action}` : ''}.`,
      )
    : '';
  sections.push({
    number: '1',
    title: tr('Worum es geht', 'What this is about'),
    paras: [problem, purpose].filter(Boolean),
    missing: !problem && !purpose,
  });

  // 2. Für wen
  const audience = dash(p.audience);
  const needs = firstSentence((brief.brief_needs as string) ?? '');
  const audFromBrief = firstSentence((brief.brief_audience as string) ?? '');
  sections.push({
    number: '2',
    title: tr('Für wen', 'Who it is for'),
    paras: [
      audFromBrief || audience,
      p.job ? tr(`Wofür sie uns holen: ${p.job}.`, `What they hire us for: ${p.job}.`) : '',
      needs ? tr(`Was sie brauchen: ${needs}.`, `What they need: ${needs}.`) : '',
    ].filter(Boolean).map((x) => x.replace(/\.\.$/, '.')),
    missing: !audFromBrief && !audience,
  });

  // 3. Shift
  sections.push({
    number: '3',
    title: tr('Was sich im Kopf ändern soll', 'What should change in their heads'),
    shift: { now: p.shift.now || todo, next: p.shift.next || todo, action: p.shift.action || todo },
    missing: !p.shift.now && !p.shift.next,
  });

  // 4. Die eine Botschaft
  const oneThing = ((brief.brief_one_thing as string) ?? '').trim();
  sections.push({
    number: '4',
    title: tr('Die eine Botschaft', 'The one message'),
    emphasis: oneThing || todo,
    paras: oneThing ? [tr('Alles, was wir machen, zahlt auf diesen Satz ein. Was nicht einzahlt, fliegt raus.', 'Everything we make pays into this sentence. Whatever does not, goes.')] : [],
    missing: !oneThing,
  });

  // 5. Belege
  const proof = lines(b.proof);
  const mis = firstSentence((deep.dd_misperception as string) ?? '');
  if (mis) proof.push(tr(`Das größte Missverständnis offen ansprechen: „${mis.replace(/\.$/, '')}“.`, `Address the biggest misunderstanding openly: “${mis.replace(/\.$/, '')}”.`));
  sections.push({ number: '5', title: tr('Warum man uns das glauben soll', 'Why people should believe us'), bullets: proof, missing: proof.length === 0 });

  // 6. Ton
  const toneLine = firstSentence(((brief.brief_tone as string) || (brief.brief_voice as string)) ?? '');
  const tone: string[] = [];
  if (p.voice.length) tone.push(tr(`So: ${p.voice.join(', ')}.`, `Like this: ${p.voice.join(', ')}.`));
  if (p.avoid.length) tone.push(tr(`Nicht so: ${p.avoid.join(', ')}.`, `Not like this: ${p.avoid.join(', ')}.`));
  if (toneLine) tone.push(toneLine);
  sections.push({ number: '6', title: tr('Ton', 'Tone'), paras: tone, missing: tone.length === 0 });

  // 7. Wo und wie
  const where: string[] = [];
  const f = formats[0];
  if (f) where.push(tr(`Leitformat: ${f.name}. ${f.description} Rhythmus: ${f.cadence}. Plattformen: ${f.platforms.join(', ')}.`, `Lead format: ${f.name}. ${f.description} Rhythm: ${f.cadence}. Platforms: ${f.platforms.join(', ')}.`));
  const h = hooks[0];
  if (h) where.push(tr(`Einstieg: „${h.hook}“ als ${h.format} auf ${h.platform.join(', ')}.`, `Opening: “${h.hook}” as a ${h.format} on ${h.platform.join(', ')}.`));
  if (where.length) where.push(tr('Die übrigen Hooks und Formate stehen im Strategiepapier. Hier steht nur, womit wir anfangen.', 'The other hooks and formats are in the strategy paper. This is only where we start.'));
  sections.push({ number: '7', title: tr('Wo und in welcher Form', 'Where and in what form'), bullets: where, missing: where.length === 0 });

  // 8. Lieferumfang
  const deliv = lines(b.deliverables);
  sections.push({ number: '8', title: tr('Was wir brauchen', 'What we need'), bullets: deliv, missing: deliv.length === 0 });

  // 9. Pflicht und Tabu
  const pt: string[] = [];
  if (b.must.trim()) pt.push(`${tr('Pflicht', 'Must have')}: ${lines(b.must).join(', ')}`);
  if (b.nogo.trim()) pt.push(`${tr('Tabu', 'No-go')}: ${lines(b.nogo).join(', ')}`);
  sections.push({ number: '9', title: tr('Pflicht und Tabu', 'Must have and no-go'), bullets: pt, missing: pt.length === 0 });

  // 10. Rahmen
  const frame: string[] = [];
  if (b.budget.trim()) frame.push(`${tr('Budget', 'Budget')}: ${b.budget.trim()}`);
  if (b.deadline.trim()) frame.push(`${tr('Termin', 'Deadline')}: ${b.deadline.trim()}`);
  sections.push({ number: '10', title: tr('Rahmen', 'Budget and timing'), bullets: frame, missing: frame.length === 0 });

  // 11. Erfolg
  const succ: string[] = [];
  if (b.success.trim()) succ.push(b.success.trim());
  succ.push(tr('Zum Vergleich mit früher: Interaktionen pro Post statt Views. Die Plattformen zählen Views seit 2026 anders (Metricool 2027).', 'When comparing with earlier figures: interactions per post rather than views. The platforms have counted views differently since 2026 (Metricool 2027).'));
  sections.push({ number: '11', title: tr('Woran wir merken, dass es wirkt', 'How we will know it works'), bullets: succ, missing: !b.success.trim() });

  // 12. Gut zu wissen
  const know: string[] = [];
  if (trend) {
    const pubs = Array.from(new Set(trend.signal.sources.map((x) => publisher(x.label)))).join(', ');
    const via = trend.signal.sources.some((x) => x.label.includes('via The Trend File')) ? tr(', via The Trend File 2027', ', via The Trend File 2027') : '';
    know.push(`${tr('Trend', 'Trend')}: ${trend.signal.title}. ${firstSentence(trend.signal.move)} (${pubs}${via})`);
  }
  const vp = r.violatedPrinciples[0];
  if (vp && PRINCIPLES_BY_ID[vp.id]) {
    const pr = PRINCIPLES_BY_ID[vp.id];
    know.push(tr(`Schwachstelle aus der Strategie: ${pr.name} (${pr.id}). ${firstSentence(pr.leosCheck)}`, `Weak spot from the strategy: ${pr.name} (${pr.id}). ${firstSentence(pr.leosCheck)}`));
  }
  if (know.length) sections.push({ number: '12', title: tr('Gut zu wissen', 'Good to know'), bullets: know });

  // 13. Freigabe
  const appr: string[] = [];
  if (b.approver.trim()) appr.push(b.approver.trim() + (b.approverNeeds.trim() ? tr(`. Braucht: ${b.approverNeeds.trim()}`, `. Needs: ${b.approverNeeds.trim()}`) : ''));
  sections.push({
    number: String(sections.length + 1),
    title: tr('Wer am Ende Ja sagen muss', 'Who has to say yes in the end'),
    paras: appr,
    missing: appr.length === 0,
  });

  const date = new Date().toLocaleDateString(dateLocale());
  return {
    title: `${tr('Kreativ-Briefing', 'Creative Brief')}: ${s.projectName || tr('Unbenanntes Projekt', 'Untitled project')}`,
    meta: [s.clientName || '—', `${tr('Stand', 'As of')} ${date}`, b.approver.trim() ? `${tr('Freigabe', 'Sign-off')}: ${b.approver.trim()}` : ''].filter(Boolean),
    sections,
  };
}

export function briefingToMarkdown(doc: BriefingDoc): string {
  const out: string[] = [];
  out.push(`# ${doc.title}`);
  out.push(doc.meta.map((m, i) => (i === 0 ? `**${m}**` : m)).join(' · '));
  out.push('');
  for (const sec of doc.sections) {
    out.push(`## ${sec.number}. ${sec.title}`);
    if (sec.missing && !sec.paras?.length && !sec.bullets?.length && !sec.emphasis && !sec.shift) {
      out.push(`_${tr('noch offen', 'still open')}_`);
    }
    if (sec.emphasis) out.push(`**${sec.emphasis}**`);
    if (sec.shift) {
      out.push(`| ${tr('Heute glauben sie', 'Today they believe')} | ${tr('Danach sollen sie glauben', 'Afterwards they should believe')} | ${tr('Und dann tun sie', 'And then they')} |`);
      out.push('|---|---|---|');
      out.push(`| ${sec.shift.now} | ${sec.shift.next} | ${sec.shift.action} |`);
    }
    for (const p of sec.paras ?? []) out.push(p);
    for (const b of sec.bullets ?? []) out.push(`- ${b}`);
    out.push('');
  }
  return out.join('\n');
}

export function exportBriefingMarkdown(s: SessionState, b: BriefingAnswers, withStrategy: boolean) {
  const doc = buildBriefing(s, b);
  let md = briefingToMarkdown(doc);
  if (withStrategy) md += `\n---\n\n${tr('# Anhang: Strategiepapier', '# Appendix: Strategy paper')}\n\n` + toMarkdown(s).replace(/^# /, '## ');
  const slug = (s.projectName || 'projekt').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  downloadFile(`leo-briefing-${slug || 'projekt'}.md`, md, 'text/markdown;charset=utf-8');
}
