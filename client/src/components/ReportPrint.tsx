import type { ReactNode } from 'react';
import type { SessionState } from '@/lib/types';
import { MODULE_ORDER, MODULE_META, TRACKS } from '@/lib/types';
import { compressPersona, deriveHooks, formatRecommendations, risks, sessionScore } from '@/lib/leo-engine';
import { sessionTrends } from '@/lib/trend-context';
import { TREND_DOMAINS, formatSourceDate } from '@/lib/trends';
import { PRINCIPLES_BY_ID } from '@/lib/playbook';
import { tr, dateLocale } from '@/lib/i18n';

/** Druckfassung des Strategiepapiers. Am Bildschirm unsichtbar, beim Drucken (oder „Als PDF sichern“) die ganze Seite. */
export function ReportPrint({ s }: { s: SessionState }) {
  const persona = compressPersona(s);
  const hooks = deriveHooks(s);
  const formats = formatRecommendations(s);
  const r = risks(s);
  const trends = sessionTrends(s, 4);
  const date = new Date(s.startedAt || Date.now()).toLocaleDateString(dateLocale());
  const notes = MODULE_ORDER.map((mid) => ({ mid, text: ((s.modules[mid]?.answers.columbo as string) ?? '').trim() })).filter((n) => n.text);

  return (
    <article className="hidden print:block print-plain text-sm leading-relaxed" data-testid="report-print">
      <h1 className="font-serif text-4xl leading-tight">
        {tr('Strategiepapier', 'Strategy paper')}: {s.projectName || tr('Unbenanntes Projekt', 'Untitled project')}
      </h1>
      <p className="mt-2">
        {[
          s.clientName || '—',
          s.track ? `${TRACKS[s.track].code} ${TRACKS[s.track].name}` : '',
          `${tr('Stand', 'As of')} ${date}`,
          `Social-First-Score ${sessionScore(s)} / 100`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <Sec title={tr('Verdichtete Persona', 'Condensed persona')}>
        <p className="font-serif text-xl leading-snug">{persona.oneLiner}</p>
        <Line k="Audience" v={persona.audience} />
        <Line k="Promise" v={persona.promise} />
        {persona.job && <Line k={s.track === 'founder' ? tr('Wofür Leute dich buchen', 'What people book you for') : tr('Wofür Leute euch holen', 'What people hire you for')} v={persona.job} />}
        {persona.follow && <Line k={tr('Wofür Leute dir folgen', 'What people follow you for')} v={persona.follow} />}
        <Line k="Voice" v={persona.voice.join(', ') || '—'} />
        <Line k={tr('Vermeiden', 'Avoid')} v={persona.avoid.join(', ') || '—'} />
      </Sec>

      {(persona.shift.now || persona.shift.next) && (
        <Sec title="Shift">
          <Line k={tr('Heute glauben sie', 'Today they believe')} v={persona.shift.now || '—'} />
          <Line k={tr('Danach sollen sie glauben', 'Afterwards they should believe')} v={persona.shift.next || '—'} />
          {persona.shift.action && <Line k={tr('Handlung', 'Action')} v={persona.shift.action} />}
          {persona.shift.oneThing && <Line k={tr('Der eine Satz', 'The one sentence')} v={persona.shift.oneThing} />}
        </Sec>
      )}

      {notes.length > 0 && (
        <Sec title={tr('Eine Frage noch', 'One more thing')}>
          <ul className="list-disc pl-5 space-y-1">
            {notes.map((n) => (
              <li key={n.mid}>
                {MODULE_META[n.mid].title}: {n.text}
              </li>
            ))}
          </ul>
        </Sec>
      )}

      <Sec title={tr('5 Content-Hooks', '5 content hooks')}>
        <ol className="list-decimal pl-5 space-y-2">
          {hooks.map((h, i) => (
            <li key={i} className="break-inside-avoid">
              <strong>{h.hook}</strong> · {h.format} · {h.platform.join(', ')} · {h.principleId}
              <br />
              {h.reason}
            </li>
          ))}
        </ol>
      </Sec>

      <Sec title={tr('3 Format-Empfehlungen', '3 format recommendations')}>
        {formats.map((f) => (
          <div key={f.name} className="mt-3 break-inside-avoid">
            <h3 className="font-semibold">{f.name}</h3>
            <p>{f.description}</p>
            <Line k={tr('Plattformen', 'Platforms')} v={f.platforms.join(', ')} />
            <Line k={tr('Frequenz', 'Cadence')} v={f.cadence} />
            <Line k="Reason to Return" v={f.reasonToReturn} />
            <Line k={tr('Prinzipien', 'Principles')} v={f.principles.join(', ')} />
          </div>
        ))}
      </Sec>

      {trends.length > 0 && (
        <Sec title={tr('Trend-Kontext', 'Trend context')}>
          {trends.map(({ signal: t }) => (
            <div key={t.id} className="mt-3 break-inside-avoid">
              <h3 className="font-semibold">
                {t.title} ({TREND_DOMAINS[t.domain]})
              </h3>
              <p>{t.insight}</p>
              <Line k={tr('So nutzt du es', 'How to use it')} v={t.move} />
              <Line k={tr('Finger weg', 'Hands off')} v={t.skip} />
              {t.strength && (
                <Line
                  k={tr('Signalstärke', 'Signal strength')}
                  v={`${'●'.repeat(t.strength)}${'○'.repeat(4 - t.strength)} (${t.strength === 4 ? tr('4 oder mehr', '4 or more') : t.strength} ${t.strength === 1 ? 'Report' : 'Reports'})`}
                />
              )}
              <Line k={tr('Quelle', 'Source')} v={t.sources.map((src) => `${src.label}, ${formatSourceDate(src.date)}`).join('; ')} />
            </div>
          ))}
        </Sec>
      )}

      <Sec title={tr('Risiken und Schwachstellen', 'Risks and weak spots')}>
        {r.violatedPrinciples.length === 0 && r.weakAnswers.length === 0 && <p>{tr('Keine harten Verstöße gefunden. Bleib wachsam.', 'No hard violations found. Stay alert.')}</p>}
        {r.violatedPrinciples.length > 0 && (
          <ul className="list-disc pl-5">
            {r.violatedPrinciples.map(({ id, count }) => (
              <li key={id}>
                {id} {PRINCIPLES_BY_ID[id]?.name ?? ''}: {count}× {tr('verletzt', 'violated')}
              </li>
            ))}
          </ul>
        )}
        {r.weakAnswers.length > 0 && (
          <p className="mt-2">
            {tr(`${r.weakAnswers.length} Antworten sind noch schwach (Score unter 25). Die Liste steht im Markdown-Export.`, `${r.weakAnswers.length} answers are still weak (score below 25). The list is in the Markdown export.`)}
          </p>
        )}
      </Sec>

      <Sec title={tr('Style-DNA', 'Style DNA')}>
        <Line k={tr('Anziehen', 'Attract')} v={persona.voice.join(', ') || '—'} />
        <Line k={tr('Abstoßen', 'Repel')} v={persona.avoid.join(', ') || '—'} />
      </Sec>

      <p className="text-[11px] mt-8">
        {tr('Die Roh-Antworten aller Module stehen im Markdown-Export. Erstellt mit LEO Strategy Lab · listenelevateown.com', 'The raw answers of all modules are in the Markdown export. Made with LEO Strategy Lab · listenelevateown.com')}
      </p>
    </article>
  );
}

function Sec({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-mono text-tag uppercase border-b pb-1 mb-2">{title}</h2>
      {children}
    </section>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <p className="mt-1">
      <strong>{k}:</strong> {v}
    </p>
  );
}
