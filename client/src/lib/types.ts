import { localized } from './i18n';

export type ModuleId =
  | 'starter'
  | 'madlibs'
  | 'product'
  | 'casestudy'
  | 'brief'
  | 'style'
  | 'copyedit'
  | 'deepdive';

export const MODULE_ORDER: ModuleId[] = [
  'starter',
  'madlibs',
  'product',
  'casestudy',
  'brief',
  'style',
  'copyedit',
  'deepdive',
];

const MODULE_META_DE: Record<
  ModuleId,
  { number: string; title: string; subtitle: string; description: string }
> = {
  starter: {
    number: '01',
    title: 'Starter Questions',
    subtitle: 'Wer bist du, was tust du, für wen',
    description:
      'Das Fundament. Fünf Sektionen — Work, Mission, Audience, Brand, Workflow. Antworte direkt, ohne Marketing-Sprech.',
  },
  madlibs: {
    number: '02',
    title: 'Product Mad Libs',
    subtitle: 'Verdichte das Was in einem Satz',
    description:
      'Lückentext. Du füllst die Wörter aus, der Satz formt sich. Schreibe Varianten, die beste verdichtet was du wirklich tust.',
  },
  product: {
    number: '03',
    title: 'Product Questions',
    subtitle: 'Fakten sammeln, Geschichte erzählen',
    description:
      'Drei Sektionen — Fakten, Story, Anordnung. Hier wird das Produkt anfassbar.',
  },
  casestudy: {
    number: '04',
    title: 'Case Studies',
    subtitle: 'Was du schon gemacht hast — und was es bewirkt hat',
    description:
      'Mehrere Cases möglich. Ergebnisse zählen, nicht Adjektive.',
  },
  brief: {
    number: '05',
    title: 'Project Brief',
    subtitle: 'Summary, Company, Audience, Shift, Story, Style',
    description:
      'Das klassische Briefing, verdichtet. Dazu der Shift: Was glauben sie heute, was sollen sie danach glauben und tun?',
  },
  style: {
    number: '06',
    title: 'Style Attributes',
    subtitle: 'Wie soll deine Marke klingen',
    description:
      'Fünfundfünfzig Adjektive. Wähle bis zu fünf, die dich anziehen, und drei, die dich abstoßen.',
  },
  copyedit: {
    number: '07',
    title: 'Copyediting Checklist',
    subtitle: 'Style-Guide-Entscheidungen',
    description:
      'Damit Texte konsistent sind. Punkte in Akronymen, Datumsformate, Oxford-Komma — der ganze Kram. Dazu die Pflicht-Elemente für die Produktion.',
  },
  deepdive: {
    number: '08',
    title: 'Business Deep-Dive',
    subtitle: 'Folklore, Missverständnisse, Momentum',
    description:
      'Optional. Zwölf Fragen für Marken mit Geschichte. Hier liegt das Material, das keine Konkurrenz kopieren kann.',
  },
};

const MODULE_META_EN: Record<ModuleId, { subtitle: string; description: string }> = {
  starter: {
    subtitle: 'Who you are, what you do, for whom',
    description: 'The foundation. Five sections: Work, Mission, Audience, Brand, Workflow. Answer straight, no marketing speak.',
  },
  madlibs: {
    subtitle: 'Boil the what down to one sentence',
    description: 'Fill in the blanks and the sentence builds itself. Write variants. The best one says what you really do.',
  },
  product: {
    subtitle: 'Collect facts, tell the story',
    description: 'Three sections: facts, story, order. This is where the product becomes tangible.',
  },
  casestudy: {
    subtitle: 'What you have done and what it changed',
    description: 'Add as many cases as you like. Results count, adjectives do not.',
  },
  brief: {
    subtitle: 'Summary, Company, Audience, Shift, Story, Style',
    description: 'The classic brief, condensed. Plus the shift: what do they believe today, and what should they believe and do afterwards?',
  },
  style: {
    subtitle: 'How your brand should sound',
    description: 'Fifty-five adjectives. Pick up to five that attract you and three that put you off.',
  },
  copyedit: {
    subtitle: 'Style guide decisions',
    description: 'So copy stays consistent. Periods in acronyms, date formats, Oxford comma, all of it. Plus the must-haves for every production.',
  },
  deepdive: {
    subtitle: 'Folklore, misconceptions, momentum',
    description: 'Optional. Twelve questions for brands with a history. This is the material no competitor can copy.',
  },
};

export const MODULE_META = Object.fromEntries(
  (Object.keys(MODULE_META_DE) as ModuleId[]).map((id) => [id, localized(MODULE_META_DE[id], MODULE_META_EN[id])]),
) as typeof MODULE_META_DE;

export type QuestionType = 'text' | 'textarea' | 'select' | 'radio';

export type Question = {
  id: string;
  label: string;
  type: QuestionType;
  options?: string[];
  /** Anzeige-Texte zu options in der aktuellen Sprache; die Werte bleiben options */
  optionLabels?: string[];
  placeholder?: string;
  section?: string;
};

export type CaseStudyEntry = {
  cs_name?: string;
  cs_what?: string;
  cs_audience?: string;
  cs_unique?: string;
  cs_results?: string;
  cs_quotes?: string;
};

export type ModuleState = {
  id: ModuleId;
  answers: Record<string, string | string[]>;
  caseStudies?: CaseStudyEntry[];
  completedAt?: number;
};

export type TrackId = 'founder' | 'product' | 'agency' | 'refresh';

const TRACKS_DE: Record<TrackId, {
  id: TrackId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  questionCount: number;
}> = {
  founder: {
    id: 'founder',
    code: '01 / FB',
    name: 'Founder Brand',
    subtitle: 'Solo, Coach, Personal Brand, Athlet',
    description: 'Eine Person ist die Marke. Du verkaufst dich selbst — deine Erfahrung, deine Haltung, deine Stimme.',
    questionCount: 35,
  },
  product: {
    id: 'product',
    code: '02 / PL',
    name: 'Product Launch',
    subtitle: 'App, Tool, physisches Produkt, SaaS',
    description: 'Etwas Neues kommt auf den Markt. Ein klares Was, eine klare Zielgruppe, ein klarer Einsatzzweck.',
    questionCount: 49,
  },
  agency: {
    id: 'agency',
    code: '03 / AS',
    name: 'Agency / Studio',
    subtitle: 'Dienstleister, Kreativbüro, Beratung',
    description: 'Du verkaufst Können, keine Ware. Was zählt: Fallbeispiele, gute Pitches und eine Nische, in der man dich kennt.',
    questionCount: 42,
  },
  refresh: {
    id: 'refresh',
    code: '04 / BR',
    name: 'Brand Refresh',
    subtitle: 'Etablierte Marke, Neuausrichtung, Bestandsaufnahme',
    description: 'Gibt es schon, will sich neu sortieren. Hat Zahlen, hat Geschichte, hat Altlasten.',
    questionCount: 52,
  },
};

const TRACKS_EN: Record<TrackId, { subtitle: string; description: string }> = {
  founder: {
    subtitle: 'Solo, coach, personal brand, athlete',
    description: 'One person is the brand. You sell yourself: your experience, your stance, your voice.',
  },
  product: {
    subtitle: 'App, tool, physical product, SaaS',
    description: 'Something new comes to market. A clear what, a clear audience, a clear use.',
  },
  agency: {
    subtitle: 'Service provider, creative studio, consultancy',
    description: 'You sell skill, not goods. What counts: case studies, good pitches and a niche where people know you.',
  },
  refresh: {
    subtitle: 'Established brand, new direction, stocktake',
    description: 'Already exists and wants to sort itself out. Has numbers, has history, has baggage.',
  },
};

export const TRACKS = Object.fromEntries(
  (Object.keys(TRACKS_DE) as TrackId[]).map((id) => [id, localized(TRACKS_DE[id], TRACKS_EN[id])]),
) as typeof TRACKS_DE;

// ---------- Tiny Mode (leo-tiny-framework.md) ----------

export type TinyGoal = 'reach' | 'community' | 'positioning' | 'conversion';
export type ProblemType = 'Category' | 'Product' | 'Brand' | 'Culture';
export type CrispKey = 'c' | 'r' | 'i' | 's' | 'p';

export type TinyState = {
  topic: string;
  goal: TinyGoal | '';
  platforms: string[];
  audience: string;
  constraint: string;
  problemIssue: string;
  problemBecause: string;
  problemType: ProblemType | '';
  principles: string[];
  shiftNow: string;
  shiftNext: string;
  shiftAction: string;
  shiftOneThing: string;
  /** Warum-Kette: bis zu drei Nachfragen auf das BECAUSE (5 Whys) */
  whys: string[];
  /** „Wie könnten wir …?“-Frage als Auftrag fürs Team */
  hmw: string;
  passedHooks: string[]; // principleIds der Hooks, die den Group-Chat-Test bestehen
  crisp: Record<CrispKey, string>;
  next72: string;
};

/** Optionaler Schritt nach der Strategie: was das Kreativ-Briefing zusätzlich braucht */
export type BriefingAnswers = {
  proof: string;
  deliverables: string;
  must: string;
  nogo: string;
  budget: string;
  deadline: string;
  success: string;
  approver: string;
  approverNeeds: string;
};

export type SessionState = {
  clientName: string;
  projectName: string;
  track: TrackId | null;
  startedAt: number;
  modules: Record<ModuleId, ModuleState>;
  currentModule: ModuleId | null;
  tiny: TinyState;
  briefing: BriefingAnswers;
};

export type Principle = {
  id: string;
  name: string;
  source: string;
  rule: string;
  leosCheck: string;
  triggers: string[];
  antiTriggers: string[];
  /** Belegzeile aus dem Playbook-Update 2027 */
  signal2027?: { text: string; source: string };
};

export type LeoCommentItem = {
  tone: 'praise' | 'flag' | 'idea' | 'question';
  text: string;
  principleId?: string;
};

export type Hook = {
  hook: string;
  format: string;
  platform: string[];
  principleId: string;
  reason: string;
};

export type FormatRecommendation = {
  name: string;
  description: string;
  platforms: string[];
  cadence: string;
  reasonToReturn: string;
  principles: string[];
};

export type Persona = {
  oneLiner: string;
  voice: string[];
  avoid: string[];
  audience: string;
  promise: string;
  /** Jobs to be done: wofür Leute die Marke „anheuern“ */
  job: string;
  /** Personal Brand: wofür Leute folgen, auch ohne zu buchen */
  follow: string;
  shift: Shift;
};

/** Shift: was die Zielgruppe heute glaubt → was sie danach glauben und tun soll */
export type Shift = {
  now: string;
  next: string;
  action: string;
  oneThing: string;
};
