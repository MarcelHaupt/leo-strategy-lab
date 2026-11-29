// "Leo stört" — Stör-Fragen statt Pflichtfelder.
// Kuratiert und auf Deutsch neu geschrieben, inspiriert von gängigen Strategen-Fragelisten.
// Deterministisch: Jede Frage hat eine Bedingung. Es werden höchstens 2 gleichzeitig gezeigt.

import type { SessionState, TinyState, ModuleId, LeoCommentItem } from './types';
import { tr } from './i18n';

type Ctx = {
  /** alle Texte zusammen, kleingeschrieben */
  all: string;
  get: (id: string) => string;
  scope: ModuleId | 'tiny' | 'overview';
};

type Provocation = {
  id: string;
  text: string;
  /** Text mit den Worten der Person (Nachhaken). Liefert null, wenn nichts Passendes gefunden wurde. */
  echo?: (c: Ctx) => { de: string; en: string } | null;
  principleId?: string;
  scopes: (ModuleId | 'tiny' | 'overview')[];
  when: (c: Ctx) => boolean;
};

const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const hasAny = (s: string, list: string[]) => list.some((w) => s.toLowerCase().includes(w));

const BUZZ = ['innovativ', 'einzigartig', 'ganzheitlich', 'synergie', 'mehrwert', 'premium', 'qualität', 'authentisch', 'nachhaltig', 'lösung', 'leidenschaft',
  'innovative', 'unique', 'holistic', 'synergy', 'added value', 'quality', 'authentic', 'sustainable', 'solution', 'passion', 'world-class'];
const BROAD = ['alle', 'jeder', 'menschen', 'kunden', 'zielgruppe', 'jung', 'breite', 'everyone', 'everybody', 'people', 'customers', 'target group', 'young'];
const SYMPTOM = ['reichweite', 'algorithmus', 'sichtbarkeit', 'zu wenig', 'nicht genug', 'engagement', 'reach', 'algorithm', 'visibility', 'not enough', 'too few'];
const TREND = ['trend', 'viral', 'algorithmus', 'hashtag', 'challenge', 'algorithm'];
const OFFLINE = ['offline', 'vor ort', 'event', 'laden', 'halle', 'training', 'verein', 'live', 'store', 'on site', 'in person', 'shop', 'club', 'venue'];

// Wörter, hinter denen oft keine Beobachtung steckt. Leo zitiert sie zurück und fragt nach.
const VAGUE = [...BUZZ, 'echt', 'nähe', 'emotional', 'besonder', 'hochwertig', 'wertig', 'modern', 'familiär', 'persönlich', 'professionell', 'kreativ', 'spannend', 'inspirier', 'begeister',
  'real', 'genuine', 'emotional', 'special', 'high-end', 'modern', 'personal', 'professional', 'creative', 'exciting', 'inspiring'];

const STOP = ['und', 'oder', 'mit', 'für', 'der', 'die', 'das', 'den', 'dem', 'ist', 'sind', 'ein', 'eine', 'zu', 'von', 'auf', 'im', 'in', 'an', 'sehr', 'wir', 'ich',
  'and', 'or', 'with', 'for', 'the', 'a', 'an', 'is', 'are', 'to', 'of', 'on', 'at', 'very', 'we', 'our', 'i'];

/** Findet eine vage Formulierung in den Antworten und gibt sie mit dem Wort davor zurück, z. B. „echte Nähe“ */
function vaguePhrase(c: Ctx, fields: string[]): string | null {
  for (const f of fields) {
    const text = c.get(f);
    if (!text) continue;
    const tokens = text.split(/\s+/);
    for (let i = 0; i < tokens.length; i++) {
      const w = tokens[i].toLowerCase().replace(/[^a-zäöüß-]/g, '');
      if (w.length < 4 || !VAGUE.some((v) => w.startsWith(v))) continue;
      // Adjektiv + folgendes Wort („echte Nähe“, „real closeness“), sonst das Wort davor mitnehmen
      const rawNext = tokens[i + 1] ?? '';
      const next = /[.,;:!?]$/.test(tokens[i]) ? '' : rawNext.replace(/[.,;:!?„“"”)]+$/, '');
      const prev = tokens[i - 1]?.replace(/^[„“"(]+/, '');
      const phrase =
        next && !STOP.includes(next.toLowerCase())
          ? `${tokens[i]} ${next}`
          : prev && !STOP.includes(prev.toLowerCase())
            ? `${prev} ${tokens[i]}`
            : tokens[i];
      return phrase.replace(/[.,;:!?„“"”()]+/g, '').trim();
    }
  }
  return null;
}

/** Erster Satz einer Antwort, höchstens zwölf Wörter, für das Zitat in der Warum-Frage */
function shortQuote(text: string): string {
  const first = text.trim().split(/(?<=[.!?])\s|\n/)[0].replace(/[.!?…]+$/, '');
  const t = first.split(/\s+/);
  return t.length > 12 ? t.slice(0, 12).join(' ') + ' …' : first;
}

// Antworten, auf die ein „Und warum?“ passt: Ursachen, Abbrüche, Auslöser
const WHY_FIELDS = ['dd_dropout', 'brief_purpose', 'mission_why', 'audience_why', 'dd_vulnerability'];

// Personal Brand: Antwort kreist um die Person statt um das Ergebnis
const ABOUT_ME_STRONG = /persönlichkeit|meine art|meinen stil|meine energie|wie ich bin|ich ich bin|mich als person|personality|who i am|because i am me|because i'm me|my style|my energy|my vibe/i;
/** Antwort beschreibt die Person statt das Ergebnis („wegen meiner Persönlichkeit“) */
export const isAboutMe = (t: string): boolean => ABOUT_ME_STRONG.test(t);
const FIRST_PERSON = /(^|[^a-zäöüß])(ich|mich|mir|meine?[nrsm]?|me|my|myself)([^a-zäöüß]|$)/i;

const PROVOCATIONS: Provocation[] = [
  {
    id: 'job_is_me',
    text: 'Das ist das Wie. Was ist für die Leute danach erledigt?',
    principleId: 'P05',
    scopes: ['starter', 'overview'],
    when: (c) => {
      const a = c.get('audience_job_self');
      return ABOUT_ME_STRONG.test(a) || (FIRST_PERSON.test(a) && words(a) < 12);
    },
    echo: (c) => {
      const q = shortQuote(c.get('audience_job_self'));
      return {
        de: `Du schreibst: „${q}“. Das ist das Wie. Was ist für die Leute danach erledigt, wenn sie dich gebucht haben?`,
        en: `You write: “${q}”. That is the how. What is done for people afterwards, once they have booked you?`,
      };
    },
  },
  {
    id: 'why_chain',
    text: 'Und warum ist das so? Die erste Antwort ist selten die ganze Geschichte.',
    principleId: 'P05',
    scopes: ['starter', 'brief', 'deepdive', 'overview'],
    when: (c) => WHY_FIELDS.some((f) => words(c.get(f)) > 0 && words(c.get(f)) < 25),
    echo: (c) => {
      const f = WHY_FIELDS.find((x) => words(c.get(x)) > 0 && words(c.get(x)) < 25);
      if (!f) return null;
      const q = shortQuote(c.get(f));
      return {
        de: `Du schreibst: „${q}“. Und warum ist das so? Frag dich das ruhig noch zweimal. Meist liegt der eigentliche Konflikt beim dritten Warum.`,
        en: `You write: “${q}”. And why is that? Ask yourself twice more. The real conflict usually sits at the third why.`,
      };
    },
  },
  {
    id: 'symptom',
    text: 'Löst du gerade ein Symptom oder die Ursache?',
    scopes: ['tiny', 'brief', 'overview'],
    when: (c) => hasAny(c.get('because') + ' ' + c.get('brief_purpose'), SYMPTOM),
  },
  {
    id: 'who_said',
    text: 'Wer hat entschieden, dass das das richtige Problem ist? Und woher weiß diese Person das?',
    scopes: ['tiny', 'brief'],
    when: (c) => !!c.get('issue') || !!c.get('brief_purpose'),
  },
  {
    id: 'allows',
    text: 'Was macht das Problem überhaupt erst möglich?',
    scopes: ['tiny'],
    when: (c) => !!c.get('because') && words(c.get('because')) < 8,
  },
  {
    id: 'unique_access',
    text: 'Alle kommen an dieselben Kunden ran. Was hat diese Marke, was sonst niemand hat?',
    principleId: 'P05',
    scopes: ['starter', 'deepdive', 'tiny', 'overview'],
    when: (c) => (c.scope === 'tiny' ? !!c.get('audience') : !c.get('brand_competition') || words(c.get('brand_competition')) < 8),
  },
  {
    id: 'twelve',
    text: 'Würde ein Zwölfjähriger verstehen, was ihr macht?',
    scopes: ['starter', 'madlibs', 'overview'],
    when: (c) => words(c.get('work_what')) > 40 || hasAny(c.get('work_what'), BUZZ),
  },
  {
    id: 'what_mean',
    text: 'Was genau meinst du damit? Sag es ohne Adjektive.',
    scopes: ['starter', 'brief', 'product', 'overview'],
    when: (c) => hasAny(c.all, VAGUE),
    echo: (c) => {
      const p = vaguePhrase(c, ECHO_FIELDS[c.scope] ?? ECHO_FIELDS.overview ?? []);
      return p
        ? { de: `Du schreibst „${p}“. Woran würde man das sehen, ohne dass du es sagst?`, en: `You write “${p}”. How would people see that without you saying it?` }
        : null;
    },
  },
  {
    id: 'not_selling',
    text: 'Wen sprecht ihr bewusst nicht an?',
    principleId: 'P12',
    scopes: ['starter', 'brief', 'tiny', 'overview'],
    when: (c) => {
      const aud = (c.get('audience') + ' ' + c.get('audience_know') + ' ' + c.get('brief_audience')).toLowerCase();
      return BROAD.some((w) => new RegExp(`(^|[^a-zäöüß])${w}([^a-zäöüß]|$)`).test(aud));
    },
  },
  {
    id: 'so_what',
    text: 'Und? Warum sollte das irgendwen interessieren?',
    scopes: ['brief', 'overview'],
    when: (c) => !!c.get('brief_say') && !c.get('brief_improve'),
  },
  {
    id: 'would_be_true',
    text: 'Was müsste wahr sein, damit das klappt? Schreib den Satz: Wenn ___ wahr ist, können wir …',
    scopes: ['starter', 'brief'],
    when: (c) => !!c.get('mission_goals') || !!c.get('brief_goals'),
  },
  {
    id: 'what_changes',
    text: 'Wenn alles richtig läuft: Was ändert sich konkret, und woran merkst du es?',
    scopes: ['starter', 'tiny'],
    when: (c) => (c.scope === 'tiny' ? !!c.get('goal') && !c.get('shiftNext') : words(c.get('mission_world')) > 0 && words(c.get('mission_world')) < 10),
  },
  {
    id: 'shift_missing',
    text: 'Was glauben die Leute heute über euch, was falsch ist? Ohne diesen Satz gibt es keinen Shift.',
    principleId: 'P24',
    scopes: ['brief', 'tiny', 'overview'],
    when: (c) => !!(c.get('brief_say') || c.get('issue')) && !(c.get('brief_believe_now') || c.get('shiftNow')),
  },
  {
    id: 'controversy',
    text: 'Wo ist die Reibung? Ohne Widerspruch keine Kommentare.',
    principleId: 'P11',
    scopes: ['brief', 'tiny'],
    when: (c) => (c.scope === 'tiny' ? c.get('goal') === 'positioning' || c.get('goal') === 'community' : !!c.get('brief_narrative')),
  },
  {
    id: 'leave_behind',
    text: 'Was lasst ihr bewusst weg?',
    scopes: ['starter', 'product'],
    when: (c) => (c.get('mission_top3') + c.get('pq_can')).split(/[,\n;]/).length > 5,
  },
  {
    id: 'bare_minimum',
    text: 'Was ist das absolute Minimum, das funktionieren muss?',
    scopes: ['tiny'],
    when: (c) => hasAny(c.get('constraint'), ['zeit', 'budget', 'woche', 'tage', 'allein', 'handy', 'time', 'week', 'days', 'alone', 'phone']),
  },
  {
    id: 'offline',
    text: 'Was ist das Relevanteste an dem Thema, das zu 100 % offline passiert?',
    principleId: 'P07',
    scopes: ['tiny', 'product', 'casestudy'],
    when: (c) => (c.get('issue') || c.get('pq_what') || c.get('cs_what')) !== '' && !hasAny(c.all, OFFLINE),
  },
  {
    id: 'halflife',
    text: 'Läuft das in sechs Wochen noch, oder baut ihr auf Sand?',
    principleId: 'P13',
    scopes: ['tiny', 'brief', 'overview'],
    when: (c) => hasAny(c.all, ['trend', 'viral', 'hype']),
  },
  {
    id: 'no_story',
    text: 'Braucht dieser Post überhaupt eine Story? Oder reicht es, klar zu sagen, was es ist?',
    principleId: 'P03',
    scopes: ['tiny', 'brief', 'copyedit', 'overview'],
    when: (c) => hasAny(c.all, ['story', 'geschichte', 'mythos', 'manifest', 'erzählen', 'storytelling', 'narrative', 'myth', 'manifesto']),
  },
  {
    id: 'challenge_behavior',
    text: 'Was könntet ihr tun, das Social-Verhalten herausfordert, statt ihm zu folgen?',
    principleId: 'P21',
    scopes: ['tiny', 'brief', 'overview'],
    when: (c) => hasAny(c.all, TREND),
  },
  {
    id: 'outside_industry',
    text: 'Hast du das jemandem außerhalb der Branche erklärt? Was hat die Person zurückgefragt?',
    scopes: ['starter', 'product'],
    when: (c) => words(c.get('work_industry')) > 25,
  },
  {
    id: 'mood_buy',
    text: 'In welcher Stimmung sind Menschen, wenn sie kaufen oder buchen?',
    scopes: ['tiny', 'product'],
    when: (c) => c.get('goal') === 'conversion' || !!c.get('pq_where'),
  },
  {
    id: 'investigative',
    text: 'Stell dir vor, du recherchierst als Investigativjournalist über deine Zielgruppe. Wo fängst du an?',
    principleId: 'P05',
    scopes: ['starter', 'deepdive'],
    when: (c) => words(c.get('audience_know')) > 0 && words(c.get('audience_know')) < 12,
  },
  {
    id: 'ugly_first',
    text: 'Hast du es erst hässlich geschrieben, bevor du es schön gemacht hast?',
    principleId: 'P01',
    scopes: ['madlibs', 'style'],
    when: (c) => !!c.get('product_name') || !!c.get('style_attract'),
  },
  {
    id: 'now_what',
    text: 'Und jetzt? Was passiert morgen früh als Erstes?',
    scopes: ['tiny', 'brief'],
    when: (c) => (c.scope === 'tiny' ? !!c.get('crisp') && !c.get('next72') : !!c.get('brief_purpose') && !c.get('brief_next')),
  },
];

const TEXT_EN: Record<string, string> = {
  symptom: 'Are you solving a symptom or the cause?',
  who_said: 'Who decided this is the right problem? And how does that person know?',
  allows: 'What makes the problem possible in the first place?',
  unique_access: 'Everyone can reach the same customers. What does this brand have that nobody else has?',
  twelve: 'Would a twelve-year-old understand what you do?',
  what_mean: 'What exactly do you mean? Say it without adjectives.',
  not_selling: 'Who are you deliberately not talking to?',
  so_what: 'So what? Why should anyone care?',
  would_be_true: 'What would have to be true for this to work? Write the sentence: If ___ is true, we can …',
  what_changes: 'If everything goes right: what concretely changes, and how will you notice?',
  shift_missing: 'What do people believe about you today that is wrong? Without that sentence there is no shift.',
  controversy: 'Where is the friction? No contradiction, no comments.',
  leave_behind: 'What are you deliberately leaving out?',
  bare_minimum: 'What is the absolute minimum that has to work?',
  offline: 'What is the most relevant part of this topic that happens 100 % offline?',
  halflife: 'Will this still work in six weeks, or are you building on sand?',
  no_story: 'Does this post even need a story? Or is it enough to say clearly what it is?',
  challenge_behavior: 'What could you do that challenges social behaviour instead of following it?',
  outside_industry: 'Have you explained this to someone outside the industry? What did they ask back?',
  mood_buy: 'What mood are people in when they buy or book?',
  investigative: 'Imagine you are an investigative journalist researching your audience. Where do you start?',
  ugly_first: 'Did you write it ugly first, before you made it pretty?',
  why_chain: 'And why is that? The first answer is rarely the whole story.',
  job_is_me: 'That is the how. What is done for people afterwards?',
  now_what: 'And now? What happens first thing tomorrow morning?',
};

// Wo Leo nach vagen Formulierungen sucht, je Modul
const ECHO_FIELDS: Partial<Record<Ctx['scope'], string[]>> = {
  starter: ['work_what', 'mission_matter', 'audience_core', 'audience_friend', 'brand_person', 'mission_world', 'audience_job'],
  brief: ['brief_say', 'brief_narrative', 'brief_improve', 'brief_traits', 'brief_voice', 'brief_tone', 'brief_values'],
  product: ['pq_what', 'pq_purpose', 'pq_reputation', 'pq_can'],
  overview: ['work_what', 'audience_core', 'brief_say', 'brief_narrative', 'pq_what', 'mission_matter'],
};

const ofValue = (v: unknown): string =>
  typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : '';

function sessionCtx(s: SessionState, scope: Ctx['scope']): Ctx {
  const flat: Record<string, string> = {};
  for (const mod of Object.values(s.modules)) {
    for (const [k, v] of Object.entries(mod.answers)) flat[k] = ofValue(v);
    (mod.caseStudies ?? []).forEach((cs) => {
      for (const [k, v] of Object.entries(cs)) flat[k] = (flat[k] ? flat[k] + ' ' : '') + (v ?? '');
    });
  }
  // nur die Texte des aktuellen Moduls zählen für "all", sonst alles
  const scoped =
    scope !== 'overview' && scope !== 'tiny' && s.modules[scope]
      ? Object.values(s.modules[scope].answers).map(ofValue)
      : Object.values(flat);
  return { all: scoped.join(' ').toLowerCase(), get: (id) => (flat[id] ?? '').trim(), scope };
}

function tinyCtx(t: TinyState): Ctx {
  const map: Record<string, string> = {
    issue: t.problemIssue,
    because: t.problemBecause,
    audience: t.audience,
    constraint: t.constraint,
    goal: t.goal,
    shiftNow: t.shiftNow,
    shiftNext: t.shiftNext,
    crisp: Object.values(t.crisp).join(' '),
    next72: t.next72,
  };
  const all = [t.topic, t.problemIssue, t.problemBecause, t.audience, t.constraint, t.shiftNow, t.shiftNext].join(' ').toLowerCase();
  return { all, get: (id) => (map[id] ?? '').trim(), scope: 'tiny' };
}

// Spezifische Fragen zuerst, die allgemeinen (immer passenden) zuletzt
const GENERIC = ['who_said', 'unique_access', 'would_be_true'];
const ORDERED = [
  ...PROVOCATIONS.filter((p) => !GENERIC.includes(p.id)),
  ...GENERIC.map((id) => PROVOCATIONS.find((p) => p.id === id)!),
];

function pick(c: Ctx, max: number): LeoCommentItem[] {
  return ORDERED.filter((p) => p.scopes.includes(c.scope))
    .filter((p) => {
      try {
        return p.when(c);
      } catch {
        return false;
      }
    })
    .slice(0, max)
    .map((p) => {
      let e: { de: string; en: string } | null = null;
      try {
        e = p.echo ? p.echo(c) : null;
      } catch {
        e = null;
      }
      const text = e ? tr(e.de, e.en) : tr(p.text, TEXT_EN[p.id] ?? p.text);
      return { tone: 'question' as const, text, principleId: p.principleId };
    });
}

/** Für die lange Session: Übersicht/Report ('overview') oder ein einzelnes Modul */
export function provocations(s: SessionState, scope: ModuleId | 'overview' = 'overview', max = 2): LeoCommentItem[] {
  return pick(sessionCtx(s, scope), max);
}

export function tinyProvocations(t: TinyState, max = 2): LeoCommentItem[] {
  return pick(tinyCtx(t), max);
}
