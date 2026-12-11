import type { SessionState, LeoCommentItem, Hook, FormatRecommendation, Persona, TrackId } from './types';
import { PRINCIPLES } from './playbook';
import { provocations, isAboutMe } from './leo-provocations';
import { tr, getLang } from './i18n';
import { styleLabel } from './questions';

const TRACK_HOOK_BIAS: Record<TrackId, { formats: string[]; principles: string[] }> = {
  founder:  { formats: ['Reel', 'Story', 'POV-Video'],            principles: ['P22', 'P07', 'P25'] },
  product:  { formats: ['Carousel', 'Reveal', 'BTS'],             principles: ['P06', 'P03', 'P19'] },
  agency:   { formats: ['Case Study', 'Carousel', 'Newsletter'],  principles: ['P23', 'P12', 'P20'] },
  refresh:  { formats: ['Manifesto', 'Series', 'Anti-Recap'],     principles: ['P24', 'P21', 'P13'] },
};

// 1. Score-Berechnung pro Antwort
export function scoreAnswer(text: string): {
  score: number;
  matchedPrinciples: string[];
  violatedPrinciples: string[];
} {
  if (!text || !text.trim()) {
    return { score: 0, matchedPrinciples: [], violatedPrinciples: [] };
  }
  const lower = text.toLowerCase();
  const matched: string[] = [];
  const violated: string[] = [];

  for (const p of PRINCIPLES) {
    const triggerHits = p.triggers.filter((t) => lower.includes(t.toLowerCase())).length;
    const antiHits = p.antiTriggers.filter((t) => lower.includes(t.toLowerCase())).length;
    if (triggerHits >= 1) matched.push(p.id);
    if (antiHits >= 1) violated.push(p.id);
  }

  const wordCount = text.trim().split(/\s+/).length;
  const lengthScore = Math.min(40, wordCount * 0.8);
  const specificityScore = Math.min(20, (text.match(/\d+|"[^"]+"|„[^"]+"/g)?.length ?? 0) * 5);
  const principleScore = Math.min(40, matched.length * 8) - violated.length * 6;
  const total = Math.max(0, Math.min(100, lengthScore + specificityScore + principleScore));

  return { score: Math.round(total), matchedPrinciples: matched, violatedPrinciples: violated };
}

// Helper: collect all text answers across modules
function allAnswers(s: SessionState): { moduleId: string; questionId: string; text: string }[] {
  const out: { moduleId: string; questionId: string; text: string }[] = [];
  for (const [moduleId, mod] of Object.entries(s.modules)) {
    for (const [qid, val] of Object.entries(mod.answers)) {
      if (typeof val === 'string') out.push({ moduleId, questionId: qid, text: val });
    }
    if (moduleId === 'casestudy' && mod.caseStudies) {
      mod.caseStudies.forEach((cs, i) => {
        for (const [k, v] of Object.entries(cs)) {
          if (typeof v === 'string' && v) out.push({ moduleId, questionId: `${k}_${i}`, text: v });
        }
      });
    }
  }
  return out;
}

// 2. Session-Score
export function sessionScore(s: SessionState): number {
  const answers = allAnswers(s).filter((a) => a.text.trim().length > 0);
  if (answers.length === 0) return 0;
  const sum = answers.reduce((acc, a) => acc + scoreAnswer(a.text).score, 0);
  return Math.round(sum / answers.length);
}

// 3. LEO Kommentar-Generator
export function leoComments(s: SessionState): LeoCommentItem[] {
  const out: LeoCommentItem[] = [];
  const answers = allAnswers(s);
  const totalText = answers.map((a) => a.text).join(' ').toLowerCase();
  const totalWords = answers.reduce((acc, a) => acc + a.text.trim().split(/\s+/).length, 0);

  // Praise: substantive answers
  if (totalWords > 200) {
    out.push({
      tone: 'praise',
      text: tr('Da steckt Arbeit drin. Man merkt, dass du zugehört hast. Das ist P05.', 'There is real work in this. You can tell you have listened. That is P05.'),
      principleId: 'P05',
    });
  }

  // Flag: marketing-speak
  const marketingFlags = ['innovativ', 'lösung', 'synergi', 'best-in-class', 'world-class', 'next level', 'state of the art', 'disruptiv', 'innovative', 'solution', 'game-chang', 'cutting-edge'];
  const flagsHit = marketingFlags.filter((f) => totalText.includes(f));
  if (flagsHit.length >= 1) {
    out.push({
      tone: 'flag',
      text: tr(`„${flagsHit[0]}“ könnte jede Firma über sich schreiben. Sag lieber, was ihr konkret macht. P04.`, `“${flagsHit[0]}” is something any company could write about itself. Say what you actually do instead. P04.`),
      principleId: 'P04',
    });
  }

  // Flag: vagueness
  const vagueAnswers = answers.filter((a) => a.text.trim().split(/\s+/).length < 6 && a.text.trim().length > 0);
  if (vagueAnswers.length >= 4) {
    out.push({
      tone: 'flag',
      text: tr(
        `${vagueAnswers.length} Antworten haben weniger als sechs Wörter. Das ist keine Strategie, das sind Notizen. Geh nochmal rein.`,
        `${vagueAnswers.length} answers have fewer than six words. That is not a strategy, those are notes. Go back in.`,
      ),
    });
  }

  // Idea: BTS
  const work = (s.modules.starter?.answers.work_what as string) ?? '';
  const workflow = (s.modules.starter?.answers.workflow_feedback as string) ?? '';
  if (work.length > 30 || workflow.length > 30) {
    out.push({
      tone: 'idea',
      text: tr('In deiner Antwort zum Ablauf steckt eine Serie: drei Folgen hinter den Kulissen, jede endet offen. P06.', 'There is a series in your answer about how you work: three behind-the-scenes episodes, each ending open. P06.'),
      principleId: 'P06',
    });
  }

  // Praise: numbers / receipts
  const receiptHits = totalText.match(/\d+/g)?.length ?? 0;
  if (receiptHits >= 3) {
    out.push({
      tone: 'praise',
      text: tr('Zahlen statt Adjektive. Genau so. P23.', 'Numbers instead of adjectives. Exactly. P23.'),
      principleId: 'P23',
    });
  }

  // Idea: niche
  const audienceText = answers.filter((a) => a.questionId.includes('audience')).map((a) => a.text).join(' ');
  if (audienceText.length > 50 && !audienceText.toLowerCase().match(/breit|alle|jeder|massen|everyone|everybody|broad|mass/)) {
    out.push({
      tone: 'idea',
      text: tr('Die Zielgruppe ist klar. Jetzt fehlt ein Wort, das nur diese Leute sofort verstehen. P16.', 'The audience is clear. Now you need one word only these people get straight away. P16.'),
      principleId: 'P16',
    });
  }

  // Flag: missing case studies (nur für Tracks, in denen Cases sichtbar sind)
  const csTrackRelevant = s.track === 'agency' || s.track === 'refresh' || s.track === null;
  if (csTrackRelevant) {
    const cs = s.modules.casestudy?.caseStudies ?? [];
    const csFilled = cs.filter((c) => c.cs_results || c.cs_what).length;
    if (csFilled === 0) {
      out.push({
        tone: 'flag',
        text: tr('Noch keine Case Studies. Ohne Beleg ist alles nur behauptet. P23.', 'No case studies yet. Without proof, everything is just a claim. P23.'),
        principleId: 'P23',
      });
    }
  }

  // Idea: format derivation
  const productName = (s.modules.madlibs?.answers.product_name as string) ?? '';
  if (productName) {
    out.push({
      tone: 'idea',
      text: tr(`„${productName}“ hat einen Namen. Jetzt fehlt das Format. Denk wie im Fernsehen: drei Folgen, und jede gibt einen Grund, nächste Woche wiederzukommen. P08.`, `“${productName}” has a name. Now it needs a format. Think like TV: three episodes, each giving a reason to come back next week. P08.`),
      principleId: 'P08',
    });
  }

  // Praise: style picked
  const attractCount = (s.modules.style?.answers.style_attract as string[] | undefined)?.length ?? 0;
  if (attractCount >= 3) {
    out.push({
      tone: 'praise',
      text: tr(`${attractCount} Adjektive für den Ton gewählt. Daran kannst du jeden Post messen. P14.`, `${attractCount} adjectives for the tone. You can hold every post against them. P14.`),
      principleId: 'P14',
    });
  }

  const folklore = (s.modules.deepdive?.answers.dd_folklore as string) ?? '';
  if (folklore.trim().split(/\s+/).length >= 8) {
    out.push({
      tone: 'praise',
      text: tr('Da ist eine Geschichte, die nur ihr habt. Die kann keiner kopieren. P16.', 'That is a story only you have. Nobody can copy it. P16.'),
      principleId: 'P16',
    });
  }

  // Leo stört: höchstens 2 Stör-Fragen, immer am Ende
  return [...out.slice(0, 6), ...provocations(s, 'overview', 2)];
}

// 4. Verdichtung
export function compressPersona(s: SessionState): Persona {
  const ml = s.modules.madlibs?.answers ?? {};
  const starter = s.modules.starter?.answers ?? {};
  const styleMod = s.modules.style?.answers ?? {};

  const oneLiner = buildOneLiner(s);
  const voice = ((styleMod.style_attract as string[]) ?? []).slice(0, 5).map(styleLabel);
  const avoid = ((styleMod.style_avoid as string[]) ?? []).slice(0, 3).map(styleLabel);

  const audience = compress([
    ml.audience_noun as string,
    starter.audience_know as string,
    starter.audience_friend as string,
  ]);

  const promise = compress([
    starter.mission_world as string,
    starter.mission_matter as string,
    starter.mission_why as string,
  ]);

  // Eine Antwort, die nur die Person beschreibt („wegen meiner Art“), ist kein Job. Leo fragt dazu im Starter nach.
  const jobRaw = ((starter.audience_job as string) || (starter.audience_job_self as string)) ?? '';
  const job = isAboutMe(jobRaw) ? '' : firstSentence(jobRaw);
  const follow = firstSentence((starter.audience_follow as string) ?? '');

  const brief = s.modules.brief?.answers ?? {};
  const shift = {
    now: firstSentence((brief.brief_believe_now as string) ?? ''),
    next: firstSentence((brief.brief_believe_next as string) ?? ''),
    action: firstSentence((brief.brief_action as string) ?? ''),
    oneThing: firstSentence((brief.brief_one_thing as string) ?? ''),
  };

  return { oneLiner, voice, avoid, audience, promise, job, follow, shift };
}

function compress(parts: (string | undefined)[]): string {
  const filled = parts.filter((p) => p && p.trim()).map((p) => firstSentence(p!));
  if (filled.length === 0) return '—';
  return filled[0];
}

function firstSentence(text: string): string {
  const s = text.trim().split(/[.!?\n]/)[0];
  return s.length > 160 ? s.slice(0, 157) + '…' : s;
}

function buildOneLiner(s: SessionState): string {
  const ml = s.modules.madlibs?.answers ?? {};
  const name = (ml.product_name as string) ?? (s.projectName || tr('Das Produkt', 'The product'));
  const helpsRaw = (ml.helps_lets as string) ?? 'hilft';
  const helps = getLang() === 'en' ? (helpsRaw === 'lässt' ? 'lets' : 'helps') : helpsRaw;
  const audience = (ml.audience_noun as string) ?? tr('Menschen', 'people');
  const verb1 = (ml.verb1 as string) ?? '';
  const verb2 = (ml.verb2 as string) ?? '';
  const object = (ml.object as string) ?? '';
  const verb3 = (ml.verb3 as string) ?? '';
  const adverb = (ml.adverb as string) ?? '';

  if (verb1 && audience && object) {
    const line = tr(
      `${name} ${helps} ${audience} ${verb1}${verb2 ? ` und ${verb2}` : ''} ${object}${verb3 ? `, damit sie ${verb3} ${adverb}` : ''}.`,
      `${name} ${helps} ${audience} ${verb1}${verb2 ? ` and ${verb2}` : ''} ${object}${verb3 ? ` so they can ${verb3} ${adverb}` : ''}.`,
    );
    return line.replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').trim();
  }
  // Fallback: starter work_what
  const work = (s.modules.starter?.answers.work_what as string) ?? '';
  if (work) return firstSentence(work);
  return tr('Noch kein Satz, der sagt, was ihr macht.', 'No sentence yet that says what you do.');
}

// 5. Hooks — track-aware
export function deriveHooks(s: SessionState): Hook[] {
  const persona = compressPersona(s);
  const ml = s.modules.madlibs?.answers ?? {};
  const starter = s.modules.starter?.answers ?? {};
  const product = s.modules.product?.answers ?? {};

  const productName = (ml.product_name as string) || s.projectName || tr('das Produkt', 'the product');
  const audience = (ml.audience_noun as string) || tr('sie', 'they');
  const verb1 = (ml.verb1 as string) || tr('arbeiten', 'working');
  const industry = ((starter.work_industry as string) || tr('die Branche', 'the industry')).split(/[.,\n]/)[0].trim();
  const workflow = ((starter.workflow_feedback as string) || '').split(/\n/)[0];
  const process = ((product.pq_process as string) || '').split(/\n/)[0];
  const clientName = s.clientName || productName;

  // Track-spezifische Hooks
  const trackHooks: Record<TrackId, Hook[]> = {
    founder: [
      {
        hook: tr(`Drei Dinge, die mich gekostet haben, bevor ich sie kapiert habe.`, `Three things that cost me before I understood them.`),
        format: 'Reel',
        platform: ['Instagram', 'TikTok'],
        principleId: 'P22',
        reason: tr('Was du selbst erlebt hast, glaubt man dir eher als jede Theorie.', 'What you have lived through is more believable than any theory.'),
      },
      {
        hook: tr(`Was ich heute meinem 25-jährigen Ich sagen würde — über ${industry}.`, `What I would tell my 25-year-old self today about ${industry}.`),
        format: 'POV-Video',
        platform: ['TikTok', 'Instagram Reels'],
        principleId: 'P07',
        reason: tr('Eine Person, ein Gedanke, kein Skript.', 'One person, one thought, no script.'),
      },
      {
        hook: tr(`Die unbequeme Frage, die ${audience} sich nie laut stellen.`, `The uncomfortable question ${audience} never ask out loud.`),
        format: 'Story',
        platform: ['Instagram Stories'],
        principleId: 'P25',
        reason: tr('Die unbequeme Frage holt Antworten. In Stories trauen sich die Leute eher.', 'The uncomfortable question gets answers. People open up more in Stories.'),
      },
      {
        hook: workflow
          ? tr(`Mein Tag, bevor ich verstanden habe, dass ${verb1} der falsche Hebel war.`, `My day before I understood that ${verb1} was the wrong lever.`)
          : tr('Ein Tag in 60 Sekunden. Nichts geschönt.', 'A day in 60 seconds. Nothing polished.'),
        format: 'Reel',
        platform: ['Instagram', 'TikTok'],
        principleId: 'P01',
        reason: tr('Ein Handy reicht. Was zu glatt ist, wirkt wie Werbung.', 'A phone is enough. Anything too polished looks like an ad.'),
      },
      {
        hook: tr(`${clientName} antwortet auf eure DMs — die schwierigen.`, `${clientName} answers your DMs. The difficult ones.`),
        format: tr('Story-Reihe', 'Story series'),
        platform: ['Instagram Stories'],
        principleId: 'P09',
        reason: tr('Die Fragen in deinen DMs sind fertige Themen. Du musst sie nur beantworten.', 'The questions in your DMs are ready-made topics. You only have to answer them.'),
      },
    ],
    product: [
      {
        hook: tr(`Was ${productName} kann — in einem Frame. Kein Voiceover, kein Logo.`, `What ${productName} can do, in one frame. No voiceover, no logo.`),
        format: 'Carousel',
        platform: ['Instagram', 'LinkedIn'],
        principleId: 'P03',
        reason: tr('Das erste Bild muss reichen. Wer weiterwischt, ist schon dabei.', 'The first frame has to do the job. Whoever swipes on is already in.'),
      },
      {
        hook: tr(`Drei Versuche, bevor ${productName} so funktioniert hat, wie wir wollten.`, `Three attempts before ${productName} worked the way we wanted.`),
        format: 'BTS',
        platform: ['Instagram Reels', 'TikTok'],
        principleId: 'P06',
        reason: tr('Wie etwas entsteht, interessiert mehr als der fertige Launch.', 'How something gets made is more interesting than the finished launch.'),
      },
      {
        hook: tr(`Der Moment, in dem ${productName} zum ersten Mal richtig lief.`, `The moment ${productName} worked properly for the first time.`),
        format: tr('Auflösung', 'Reveal'),
        platform: ['TikTok', 'Instagram'],
        principleId: 'P19',
        reason: tr('Der Moment, in dem es klappt, ist die Pointe. Den teilen Leute.', 'The moment it works is the punchline. That is what people share.'),
      },
      {
        hook: workflow
          ? tr(`So sieht unser Feedback-Loop aus — der Teil, der es nie ins Deck schafft.`, `This is our feedback loop: the part that never makes it into the deck.`)
          : tr(`${audience}, die ${productName} testen — ungeschnitten.`, `${audience} testing ${productName}, uncut.`),
        format: tr('Story-Reihe', 'Story series'),
        platform: ['Instagram Stories'],
        principleId: 'P23',
        reason: tr('Echte Reaktionen, echte Zahlen. Das ersetzt jede Behauptung.', 'Real reactions, real numbers. That replaces any claim.'),
      },
      {
        hook: process
          ? tr(`${productName}: was wir gelernt haben, bevor wir launchen konnten.`, `${productName}: what we learned before we could launch.`)
          : tr(`Eine Frage an euch: Was soll ${productName} als Nächstes können?`, `A question for you: what should ${productName} do next?`),
        format: tr('Umfrage', 'Poll'),
        platform: ['Instagram', 'TikTok'],
        principleId: 'P09',
        reason: tr('Wer mitentscheiden darf, schaut nach, was daraus geworden ist.', 'People who get a say come back to see what happened.'),
      },
    ],
    agency: [
      {
        hook: tr(`${clientName} × ${audience}: was wir gemacht haben, was es bewirkt hat.`, `${clientName} × ${audience}: what we did and what it changed.`),
        format: tr('Fallbeispiel', 'Case study'),
        platform: ['LinkedIn', 'Instagram'],
        principleId: 'P23',
        reason: tr('Ohne Fallbeispiel ist Können nur eine Behauptung.', 'Without a case, skill is just a claim.'),
      },
      {
        hook: tr(`Drei Pitches, die wir abgelehnt haben — und warum.`, `Three pitches we turned down, and why.`),
        format: 'Carousel',
        platform: ['LinkedIn'],
        principleId: 'P12',
        reason: tr('Wer Nein sagt, zeigt, wofür er steht.', 'Saying no shows what you stand for.'),
      },
      {
        hook: tr(`Was wir letzte Woche gelernt haben — der ehrliche Recap.`, `What we learned last week: the honest recap.`),
        format: 'Newsletter',
        platform: ['Email', 'LinkedIn'],
        principleId: 'P20',
        reason: tr('Für alle, die es genauer wissen wollen. Wer euch ins Postfach lässt, vertraut euch schon.', 'For everyone who wants the detail. People who let you into their inbox already trust you.'),
      },
      {
        hook: tr(`Was niemand über ${industry} laut sagt.`, `What nobody says out loud about ${industry}.`),
        format: 'Carousel',
        platform: ['LinkedIn', 'Instagram'],
        principleId: 'P25',
        reason: tr('Eine klare Meinung fällt auf. Ein ausgewogenes Statement nicht.', 'A clear opinion stands out. A balanced statement does not.'),
      },
      {
        hook: workflow
          ? tr(`Wie wir ${audience} briefen: der echte Workshop, nicht die Präsentation.`, `How we brief ${audience}: the real workshop, not the presentation.`)
          : tr(`Drei Methoden, die in jedem unserer Projekte vorkommen.`, `Three methods that show up in every one of our projects.`),
        format: 'BTS',
        platform: ['Instagram Reels', 'TikTok'],
        principleId: 'P06',
        reason: tr('Wer euch arbeiten sieht, braucht keinen Pitch mehr.', 'Once people have seen you work, you do not need a pitch.'),
      },
    ],
    refresh: [
      {
        hook: tr(`Was ${clientName} früher war, und warum wir jetzt anders arbeiten.`, `What ${clientName} used to be, and why we work differently now.`),
        format: tr('Ansage', 'Statement'),
        platform: ['LinkedIn', 'Instagram'],
        principleId: 'P24',
        reason: tr('Wer sich neu aufstellt, muss das einmal klar sagen. Nicht nebenbei.', 'If you change course, say it clearly once. Not in passing.'),
      },
      {
        hook: tr(`Was wir loslassen — und was bleibt.`, `What we let go of, and what stays.`),
        format: tr('Reihe', 'Series'),
        platform: ['Instagram', 'LinkedIn'],
        principleId: 'P21',
        reason: tr('Vorher und nachher nebeneinander. Das erklärt sich selbst.', 'Before and after side by side. It explains itself.'),
      },
      {
        hook: tr(`Was bei ${clientName} nicht mehr funktioniert. Ehrlich.`, `What no longer works at ${clientName}. Honestly.`),
        format: tr('Ehrlicher Rückblick', 'Honest recap'),
        platform: ['LinkedIn'],
        principleId: 'P13',
        reason: tr('Das traut sich kaum jemand. Genau deshalb hört man hin.', 'Hardly anyone dares to. That is exactly why people listen.'),
      },
      {
        hook: tr(`Drei Annahmen, mit denen wir aufräumen — und was stattdessen gilt.`, `Three assumptions we are clearing out, and what holds instead.`),
        format: 'Carousel',
        platform: ['LinkedIn', 'Instagram'],
        principleId: 'P25',
        reason: tr('Nicht neu anstreichen, sondern neu sortieren. Am besten zeigt man das an den alten Annahmen.', 'Do not repaint, rethink. The old assumptions show it best.'),
      },
      {
        hook: process
          ? tr(`Wie wir ${clientName} neu sortiert haben — der ungeschnittene Prozess.`, `How we reordered ${clientName}: the uncut process.`)
          : tr(`${clientName} hat sich verändert. Hier ist, was du als Nächstes siehst.`, `${clientName} has changed. Here is what you will see next.`),
        format: 'BTS',
        platform: ['Instagram Reels', 'TikTok'],
        principleId: 'P06',
        reason: tr('Der Umbau selbst ist das Thema. Zeig ihn, solange er läuft.', 'The change itself is the story. Show it while it happens.'),
      },
    ],
  };

  const base = s.track ? trackHooks[s.track] : trackHooks.product;

  // Inject voice if present
  if (persona.voice.length > 0 && base[2]) {
    base[2] = { ...base[2], reason: base[2].reason + ` Voice: ${persona.voice.slice(0, 3).join(', ')}.` };
  }

  // Hooks aus Shift und Deep-Dive kommen zuerst — sie stammen aus echten Antworten
  return [...insightHooks(s, persona.shift, clientName, persona.job, persona.follow), ...base].slice(0, 5);
}

function insightHooks(s: SessionState, shift: Persona['shift'], clientName: string, job = '', follow = ''): Hook[] {
  const dd = s.modules.deepdive?.answers ?? {};
  const misperception = firstSentence((dd.dd_misperception as string) ?? '');
  const folklore = firstSentence((dd.dd_folklore as string) ?? '');
  const out: Hook[] = [];

  if (shift.now) {
    out.push({
      hook: tr(`Alle denken: ${stripEnd(shift.now)}. Stimmt nicht.`, `Everyone thinks: ${stripEnd(shift.now)}. Not true.`),
      format: 'Reel',
      platform: ['Instagram Reels', 'TikTok'],
      principleId: 'P24',
      reason: shift.next
        ? tr(`Erst das Vorurteil aussprechen, dann widerlegen. Hängen bleiben soll: ${stripEnd(shift.next)}.`, `Say the prejudice out loud first, then disprove it. What should stick: ${stripEnd(shift.next)}.`)
        : tr('Erst das Vorurteil aussprechen, dann widerlegen.', 'Say the prejudice out loud first, then disprove it.'),
    });
  }
  if (misperception) {
    out.push({
      hook: tr(
        `Das größte Missverständnis über ${clientName}: ${stripEnd(misperception).replace(/^Dass /, 'dass ')}.`,
        `The biggest misunderstanding about ${clientName}: ${stripEnd(misperception).replace(/^That /, 'that ')}.`,
      ),
      format: 'Reel',
      platform: ['TikTok', 'Instagram Reels'],
      principleId: 'P11',
      reason: tr(
        'Ein Missverständnis offen aussprechen holt die Kommentare, die du sonst nie bekommst.',
        'Naming a misunderstanding openly gets you the comments you would never get otherwise.',
      ),
    });
  }
  if (job) {
    out.push({
      hook:
        s.track === 'founder'
          ? tr(`Wofür Leute ${clientName} wirklich buchen: ${stripEnd(job)}.`, `What people really book ${clientName} for: ${lowerFirstWord(stripEnd(job))}.`)
          : tr(`Wofür Leute ${clientName} wirklich holen: ${stripEnd(job)}.`, `What people really come to ${clientName} for: ${lowerFirstWord(stripEnd(job))}.`),
      format: 'Reel',
      platform: ['Instagram Reels', 'TikTok', 'LinkedIn'],
      principleId: 'P05',
      reason: tr(
        'Jobs to be done: Erzähl die Aufgabe, die erledigt ist, nicht das Produkt, das sie erledigt.',
        'Jobs to be done: tell the job that gets done, not the product that does it.',
      ),
    });
  }
  if (follow) {
    out.push({
      hook: tr(`Warum Leute ${clientName} folgen, ohne je zu buchen: ${lowerFirstWeil(stripEnd(follow))}.`, `Why people follow ${clientName} without ever booking: ${lowerFirstWord(stripEnd(follow))}.`),
      format: tr('Reihe', 'Series'),
      platform: ['Instagram', 'TikTok', 'YouTube'],
      principleId: 'P08',
      reason: tr('Das ist der Grund, warum Leute wiederkommen. Mach daraus eine feste Reihe, keinen einzelnen Post.', 'That is the reason people come back. Make it a fixed series, not a single post.'),
    });
  }
  if (folklore) {
    out.push({
      hook: tr(`Die Geschichte, die man sich bei ${clientName} intern erzählt.`, `The story people tell each other inside ${clientName}.`),
      format: tr('Story-Reihe', 'Story series'),
      platform: ['Instagram Stories', 'TikTok'],
      principleId: 'P16',
      reason: tr(`Wer die Geschichte kennt, gehört dazu. Material: ${stripEnd(folklore)}.`, `Whoever knows the story belongs. Material: ${stripEnd(folklore)}.`),
    });
  }
  if (shift.oneThing) {
    out.push({
      hook: stripEnd(shift.oneThing) + '.',
      format: 'Carousel',
      platform: ['Instagram', 'LinkedIn'],
      principleId: 'P03',
      reason: tr('Der eine Satz gehört in Frame 1, nicht ans Ende.', 'The one sentence belongs in frame 1, not at the end.'),
    });
  }
  return out.slice(0, 3);
}

/** „Weil …“ nach Doppelpunkt klein schreiben, Nomen bleiben groß */
function lowerFirstWeil(t: string): string {
  return /^(Weil|Um|Damit|Dass)\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
}

/** Ersten Buchstaben klein, außer bei Eigennamen-Verdacht (zweites Zeichen groß, z. B. „KI“) */
function lowerFirstWord(t: string): string {
  if (t.length > 1 && t[1] === t[1].toUpperCase() && t[1] !== t[1].toLowerCase()) return t;
  return getLang() === 'de' ? t : t.charAt(0).toLowerCase() + t.slice(1);
}

function stripEnd(t: string): string {
  return t.trim().replace(/[.!?…]+$/, '');
}

// 6. Format-Empfehlungen — track-aware
export function formatRecommendations(s: SessionState): FormatRecommendation[] {
  const ml = s.modules.madlibs?.answers ?? {};
  const productName = (ml.product_name as string) || s.projectName || tr('die Marke', 'the brand');
  const audience = (ml.audience_noun as string) || tr('die Community', 'the community');
  const clientName = s.clientName || productName;
  const weekly = tr('wöchentlich', 'weekly');
  const twiceWeekly = tr('zweimal wöchentlich', 'twice a week');

  const byTrack: Record<TrackId, FormatRecommendation[]> = {
    founder: [
      {
        name: tr('POV-Reels: Was ich gelernt habe', 'POV reels: what I have learned'),
        description: tr(
          `Wöchentliches Reel: ${clientName} teilt eine konkrete Lektion. Eine Kamera, ein Take, kein Skript.`,
          `Weekly reel: ${clientName} shares one concrete lesson. One camera, one take, no script.`,
        ),
        platforms: ['Instagram Reels', 'TikTok'],
        cadence: weekly,
        reasonToReturn: tr('Jede Woche eine Lektion, die etwas gekostet hat.', 'Every week a lesson that cost something.'),
        principles: ['P22', 'P07', 'P01'],
      },
      {
        name: tr('DM-Sprechstunde', 'DM Office Hours'),
        description: tr(
          `Story-Format: echte Fragen aus den DMs werden in Stories beantwortet. Niedrigschwellig, schnell, persönlich.`,
          `Story format: real questions from the DMs get answered in Stories. Low barrier, fast, personal.`,
        ),
        platforms: ['Instagram Stories'],
        cadence: twiceWeekly,
        reasonToReturn: tr('Wer fragt, sieht sich selbst — und folgt.', 'Whoever asks sees themselves, and follows.'),
        principles: ['P09', 'P05', 'P14'],
      },
      {
        name: tr('Studio-Tagebuch', 'Studio diary'),
        description: tr('Kurze Handy-Clips aus dem Alltag: Schreibtisch, Spaziergang, Training. Nichts gestellt.', 'Short phone clips from everyday life: desk, walk, training. Nothing staged.'),
        platforms: ['Instagram', 'TikTok'],
        cadence: tr('täglich', 'daily'),
        reasonToReturn: tr('Die Marke bist du. Also zeig dich.', 'You are the brand. So show yourself.'),
        principles: ['P25', 'P01', 'P07'],
      },
    ],
    product: [
      {
        name: tr('Bau-Tagebuch', 'Build diary'),
        description: tr(`Jede Woche eine Folge darüber, wie ${productName} entsteht. Rohmaterial, Sackgassen, Fehlversuche. Erst der Weg, dann das Ergebnis.`, `A weekly episode on how ${productName} comes together. Raw footage, dead ends, failed attempts. The path first, then the result.`),
        platforms: ['Instagram Reels', 'TikTok'],
        cadence: weekly,
        reasonToReturn: tr(
          'Cliffhanger am Ende jeder Folge. Nächste Woche: was nicht funktioniert hat.',
          'A cliffhanger at the end of every episode. Next week: what did not work.',
        ),
        principles: ['P06', 'P08', 'P01'],
      },
      {
        name: tr(`O-Töne: ${audience}`, `${audience} in their own words`),
        description: tr(`Kurze Clips aus DMs, Kommentaren und Sprachnachrichten von echten ${audience}. Nichts gestellt, nichts geschnitten.`, `Short clips from DMs, comments and voice notes by real ${audience}. Nothing staged, nothing cut.`),
        platforms: ['TikTok', 'Instagram Stories'],
        cadence: twiceWeekly,
        reasonToReturn: tr(
          'Jede Folge eine andere Stimme aus der Szene. Wer als Nächstes? Die Community entscheidet.',
          'Every episode a different voice from the scene. Who is next? The community decides.',
        ),
        principles: ['P05', 'P09', 'P14'],
      },
      {
        name: tr('Ein Bild, alles gesagt', 'One frame says it all'),
        description: tr(
          `Carousel oder Reel, dessen erstes Frame schon alles sagt. ${productName} in einem Bild — der Rest ist Beweis.`,
          `A carousel or reel whose first frame already says it all. ${productName} in one image; the rest is proof.`,
        ),
        platforms: ['Instagram', 'LinkedIn'],
        cadence: weekly,
        reasonToReturn: tr('Jeder Post ist ein neuer Standpunkt. Wer den Stil kennt, klickt.', 'Every post is a new stance. Whoever knows the style clicks.'),
        principles: ['P03', 'P19', 'P23'],
      },
    ],
    agency: [
      {
        name: tr('Fall des Monats', 'Case of the month'),
        description: tr('Pro Projekt ein Carousel mit sechs Slides: Problem, Erkenntnis, Idee, Umsetzung, Ergebnis, was wir gelernt haben.', 'One carousel per project with six slides: problem, insight, idea, execution, result, what we learned.'),
        platforms: ['LinkedIn', 'Instagram'],
        cadence: tr('monatlich', 'monthly'),
        reasonToReturn: tr('Echte Ergebnisse. Wer hier folgt, weiß, was er bekommt.', 'Real results. Whoever follows knows what they get.'),
        principles: ['P23', 'P12', 'P20'],
      },
      {
        name: tr('Methoden-Newsletter', 'Methods Newsletter'),
        description: tr('Alle zwei Wochen ein Newsletter mit einer Methode aus echten Projekten. Werkzeuge, Vorlagen, Beispiele.', 'A newsletter every two weeks with one method from real projects. Tools, templates, examples.'),
        platforms: ['Email', 'LinkedIn'],
        cadence: tr('zweiwöchentlich', 'every two weeks'),
        reasonToReturn: tr('Für die, die entscheiden und Zeit zum Lesen haben. Wer euch ins Postfach lässt, vertraut euch.', 'For the people who decide and have time to read. Whoever lets you into their inbox trusts you.'),
        principles: ['P20', 'P12', 'P23'],
      },
      {
        name: tr('Aus der Werkstatt', 'From the workshop'),
        description: tr('Reels aus dem Arbeitsalltag: Brainstorm, Wand voller Post-its, Kunden-Calls ohne Namen. Die Arbeit ist der Inhalt.', 'Reels from everyday work: brainstorms, a wall full of post-its, client calls without names. The work is the content.'),
        platforms: ['Instagram Reels', 'TikTok'],
        cadence: weekly,
        reasonToReturn: tr('Wer sieht, wie ihr arbeitet, bucht schneller.', 'People who see how you work book faster.'),
        principles: ['P06', 'P25', 'P01'],
      },
    ],
    refresh: [
      {
        name: tr('Die Ansage', 'The statement'),
        description: tr('Eine klare Ansage in mehreren Folgen: was bleibt, was geht, warum jetzt.', 'One clear statement in several episodes: what stays, what goes, why now.'),
        platforms: ['LinkedIn', 'Instagram'],
        cadence: tr('einmal, danach Nachfragen beantworten', 'once, then answer the follow-up questions'),
        reasonToReturn: tr('Wer die erste Folge gesehen hat, will wissen, was bleibt.', 'Whoever saw the first episode wants to know what stays.'),
        principles: ['P24', 'P21', 'P20'],
      },
      {
        name: tr('Was nicht mehr geht', 'What no longer works'),
        description: tr(
          `Was wir nicht mehr machen. Was wir falsch gesehen haben. Was wir lernen mussten. Wöchentlich, zwei Minuten, kein Hochglanz.`,
          `What we no longer do. What we got wrong. What we had to learn. Weekly, two minutes, no gloss.`,
        ),
        platforms: ['LinkedIn', 'Instagram Reels'],
        cadence: weekly,
        reasonToReturn: tr('Selbstkritik baut mehr Vertrauen auf als jede Erfolgsmeldung.', 'Self-criticism builds more trust than any success story.'),
        principles: ['P13', 'P21', 'P01'],
      },
      {
        name: tr('Umbau-Tagebuch', 'Refresh diary'),
        description: tr('Der Umbau hinter den Kulissen: Moodboards, verworfene Entwürfe, Reaktionen von Kund:innen.', 'The change behind the scenes: mood boards, discarded drafts, customer reactions.'),
        platforms: ['Instagram Stories', 'TikTok'],
        cadence: tr('mehrfach pro Woche', 'several times a week'),
        reasonToReturn: tr('Veränderung ist ein Prozess. Wer dranbleibt, fühlt sich beteiligt.', 'Change is a process. Whoever sticks with it feels involved.'),
        principles: ['P06', 'P09', 'P25'],
      },
    ],
  };

  return s.track ? byTrack[s.track] : byTrack.product;
}

export function trackBias(track: TrackId | null) {
  if (!track) return null;
  return TRACK_HOOK_BIAS[track];
}

// Risiken: aggregate violated principles + low-score answers
export function risks(s: SessionState): {
  violatedPrinciples: { id: string; count: number }[];
  weakAnswers: { moduleId: string; questionId: string; score: number }[];
} {
  const counter: Record<string, number> = {};
  const weak: { moduleId: string; questionId: string; score: number }[] = [];
  for (const a of allAnswers(s)) {
    if (!a.text.trim()) continue;
    const r = scoreAnswer(a.text);
    for (const p of r.violatedPrinciples) counter[p] = (counter[p] ?? 0) + 1;
    if (r.score < 25 && a.text.trim().length > 0) {
      weak.push({ moduleId: a.moduleId, questionId: a.questionId, score: r.score });
    }
  }
  const violatedPrinciples = Object.entries(counter)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count);
  return { violatedPrinciples, weakAnswers: weak.slice(0, 8) };
}
