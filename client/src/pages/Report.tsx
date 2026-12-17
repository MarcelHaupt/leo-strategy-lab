import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useSession } from '@/lib/session-store';
import {
  sessionScore,
  compressPersona,
  deriveHooks,
  formatRecommendations,
  risks,
  leoComments,
} from '@/lib/leo-engine';
import { ScoreRing } from '@/components/ScoreRing';
import { LeoComment } from '@/components/LeoComment';
import { ExportPanel } from '@/components/ExportPanel';
import { ReportPrint } from '@/components/ReportPrint';
import { MODULE_ORDER, MODULE_META, TRACKS } from '@/lib/types';
import { QUESTIONS, optionLabel, styleLabel } from '@/lib/questions';
import { tr } from '@/lib/i18n';
import { PRINCIPLES_BY_ID } from '@/lib/playbook';
import { isModuleVisible } from '@/lib/track-profiles';
import { sessionTrends } from '@/lib/trend-context';
import { TrendCard } from '@/components/TrendCard';

const TABS = [
  { id: 'persona', de: 'Persona', en: 'Persona' },
  { id: 'hooks', de: 'Hooks', en: 'Hooks' },
  { id: 'formate', de: 'Formate', en: 'Formats' },
  { id: 'trends', de: 'Trends', en: 'Trends' },
  { id: 'risiken', de: 'Risiken', en: 'Risks' },
  { id: 'style', de: 'Style-DNA', en: 'Style DNA' },
  { id: 'roh', de: 'Roh-Daten', en: 'Raw data' },
  { id: 'export', de: 'Export', en: 'Export' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function Report() {
  const { state } = useSession();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<TabId>('persona');

  useEffect(() => {
    if (state.startedAt === 0) navigate('/');
  }, [state.startedAt, navigate]);

  const score = sessionScore(state);
  const persona = compressPersona(state);
  const hooks = deriveHooks(state);
  const formats = formatRecommendations(state);
  const r = risks(state);
  const comments = leoComments(state);
  const trends = sessionTrends(state, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <ReportPrint s={state} />
      <div className="print:hidden">
      {/* Hero */}
      <div className="border-b border-border pb-10 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8">
          <div className="text-tag text-muted-foreground">{tr('STRATEGIE-REPORT', 'STRATEGY REPORT')}</div>
          <h1
            className="font-serif text-5xl md:text-7xl leading-[0.9] mt-2 tracking-tight"
            data-testid="text-report-title"
          >
            {state.projectName || tr('Unbenannt', 'Untitled')}
          </h1>
          <p className="text-tag text-muted-foreground mt-3">
            {tr('KLIENT', 'CLIENT')} — {state.clientName || '—'}
          </p>
          {state.track && (
            <p className="text-tag mt-1">
              <span className="text-muted-foreground">TRACK — </span>
              <span className="text-primary">{TRACKS[state.track].code}</span>
              <span className="font-serif italic ml-2 text-foreground">{TRACKS[state.track].name}</span>
            </p>
          )}
        </div>
        <div className="lg:col-span-4 flex justify-end">
          <ScoreRing score={score} size={120} label="SOCIAL-FIRST-SCORE" />
        </div>
      </div>

      {/* Optionaler nächster Schritt */}
      <BriefingCta onGo={() => navigate('/briefing')} compact />

      {/* Tabs */}
      <div className="border-b border-border mb-10 -mx-4 sm:mx-0 overflow-x-auto">
        <div className="flex gap-px min-w-max sm:min-w-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              data-testid={`tab-${t.id}`}
              className={`font-mono text-tag px-4 py-3 hover-elevate ${
                tab === t.id
                  ? 'text-foreground border-b-2 border-primary -mb-px'
                  : 'text-muted-foreground'
              }`}
            >
              {tr(t.de, t.en)}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {tab === 'persona' && (
        <div className="space-y-10 max-w-3xl" data-testid="content-persona">
          <div>
            <div className="text-tag text-muted-foreground">ONE-LINER</div>
            <p className="font-serif text-3xl md:text-4xl leading-tight mt-3" data-testid="text-oneliner">
              {persona.oneLiner}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <Block label="AUDIENCE" value={persona.audience} />
            <Block label="PROMISE" value={persona.promise} />
          </div>
          {(persona.job || persona.follow) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {persona.job && (
                <Block
                  label={state.track === 'founder' ? tr('WOFÜR LEUTE DICH BUCHEN', 'WHAT PEOPLE BOOK YOU FOR') : tr('WOFÜR LEUTE EUCH HOLEN', 'WHAT PEOPLE HIRE YOU FOR')}
                  value={persona.job}
                />
              )}
              {persona.follow && <Block label={tr('WOFÜR LEUTE DIR FOLGEN', 'WHAT PEOPLE FOLLOW YOU FOR')} value={persona.follow} />}
            </div>
          )}
          {(persona.shift.now || persona.shift.next) && (
            <div className="border-l-2 border-primary pl-5 space-y-4" data-testid="block-shift">
              <div className="text-tag text-muted-foreground">SHIFT</div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 sm:items-baseline">
                <p className="font-serif text-xl leading-snug text-muted-foreground">{persona.shift.now || '—'}</p>
                <span className="font-mono text-primary">→</span>
                <p className="font-serif text-xl leading-snug">{persona.shift.next || '—'}</p>
              </div>
              {persona.shift.action && (
                <p className="text-sm"><span className="text-tag text-muted-foreground mr-2">{tr('HANDLUNG', 'ACTION')}</span>{persona.shift.action}</p>
              )}
              {persona.shift.oneThing && (
                <p className="text-sm"><span className="text-tag text-muted-foreground mr-2">{tr('DER EINE SATZ', 'THE ONE SENTENCE')}</span>{persona.shift.oneThing}</p>
              )}
            </div>
          )}
          {(() => {
            const notes = MODULE_ORDER.filter((mid) => isModuleVisible(state.track, mid))
              .map((mid) => ({ mid, text: ((state.modules[mid]?.answers.columbo as string) ?? '').trim() }))
              .filter((n) => n.text);
            return notes.length > 0 ? (
              <div className="border-l-2 border-border pl-5 space-y-3" data-testid="block-columbo">
                <div className="text-tag text-muted-foreground">{tr('EINE FRAGE NOCH', 'ONE MORE THING')}</div>
                {notes.map((n) => (
                  <p key={n.mid} className="text-sm leading-relaxed">
                    <span className="font-mono text-tag text-primary mr-2">{MODULE_META[n.mid].number}</span>
                    {n.text}
                  </p>
                ))}
              </div>
            ) : null;
          })()}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <Block label="VOICE" value={persona.voice.join(', ') || '—'} />
            <Block label={tr('VERMEIDEN', 'AVOID')} value={persona.avoid.join(', ') || '—'} />
          </div>
          {comments.length > 0 && (
            <div className="border-t border-border pt-8 space-y-3">
              <div className="text-tag text-muted-foreground">{tr('LEO LIEST MIT', 'LEO IS READING ALONG')}</div>
              {comments.map((c, i) => (
                <LeoComment key={i} item={c} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'trends' && (
        <div className="space-y-6" data-testid="content-trends">
          <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
            {tr(
              'Trend-Kontext aus dem Radar, gematcht auf deine Antworten. Kontext, keine Strategie: Nutze nur, was zu deinem Shift und deinen Leitplanken passt.',
              'Trend context from the radar, matched to your answers. Context, not strategy: use only what fits your shift and your guardrails.',
            )}
          </p>
          {trends.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border border border-border">
              {trends.map((m) => (
                <TrendCard key={m.signal.id} signal={m.signal} reasons={m.reasons} />
              ))}
            </div>
          ) : (
            <p className="font-serif text-2xl">{tr('Noch zu wenig Material für einen Treffer. Beantworte Starter und Brief, dann sucht Leo.', 'Not enough material for a match yet. Answer Starter and Brief, then Leo searches.')}</p>
          )}
          <a href="#/trends" className="font-mono text-tag text-primary hover:underline" data-testid="link-report-trends">
            {tr('Ganzen Trend-Radar ansehen →', 'See the full trend radar →')}
          </a>
        </div>
      )}

      {tab === 'hooks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="content-hooks">
          {hooks.map((h, i) => (
            <article
              key={i}
              className="border border-border bg-card p-6 space-y-4"
              data-testid={`hook-${i}`}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-tag text-primary">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-mono text-tag text-muted-foreground">{h.principleId}</span>
              </div>
              <h3 className="font-serif text-2xl leading-tight">{h.hook}</h3>
              <div className="text-sm text-muted-foreground leading-relaxed">{h.reason}</div>
              <div className="flex items-center justify-between border-t border-border pt-3 text-tag text-muted-foreground">
                <span>{h.format}</span>
                <span>{h.platform.join(' · ')}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'formate' && (
        <div className="space-y-6 max-w-4xl" data-testid="content-formate">
          {formats.map((f, i) => (
            <article
              key={i}
              className="border border-border bg-card p-6 space-y-4"
              data-testid={`format-${i}`}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-tag text-primary">FORMAT {String(i + 1).padStart(2, '0')}</span>
                <span className="font-mono text-tag text-muted-foreground">{f.principles.join(' · ')}</span>
              </div>
              <h3 className="font-serif text-3xl leading-tight">{f.name}</h3>
              <p className="text-sm text-foreground/85 leading-relaxed">{f.description}</p>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border pt-4 text-sm">
                <div>
                  <dt className="text-tag text-muted-foreground">{tr('PLATTFORMEN', 'PLATFORMS')}</dt>
                  <dd className="mt-1">{f.platforms.join(', ')}</dd>
                </div>
                <div>
                  <dt className="text-tag text-muted-foreground">{tr('FREQUENZ', 'CADENCE')}</dt>
                  <dd className="mt-1">{f.cadence}</dd>
                </div>
                <div>
                  <dt className="text-tag text-muted-foreground">REASON TO RETURN</dt>
                  <dd className="mt-1">{f.reasonToReturn}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}

      {tab === 'risiken' && (
        <div className="space-y-8 max-w-3xl" data-testid="content-risiken">
          <div>
            <h3 className="font-serif text-2xl mb-4">{tr('Verletzte Prinzipien', 'Violated principles')}</h3>
            {r.violatedPrinciples.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr('Keine harten Verstöße. Bleib wachsam.', 'No hard violations. Stay alert.')}</p>
            ) : (
              <ul className="space-y-3">
                {r.violatedPrinciples.map(({ id, count }) => {
                  const p = PRINCIPLES_BY_ID[id];
                  return (
                    <li
                      key={id}
                      className="border-l-2 border-destructive pl-4 py-2"
                      data-testid={`violation-${id}`}
                    >
                      <div className="font-mono text-tag text-destructive">
                        {id} — {count}× {tr('verletzt', 'violated')}
                      </div>
                      <div className="font-serif text-lg mt-1">{p?.name}</div>
                      <p className="text-sm text-muted-foreground mt-1">{p?.leosCheck}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <h3 className="font-serif text-2xl mb-4">{tr('Schwache Antworten', 'Weak answers')}</h3>
            {r.weakAnswers.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr('Keine kritisch dünnen Antworten gefunden.', 'No critically thin answers found.')}</p>
            ) : (
              <ul className="space-y-2">
                {r.weakAnswers.map((w, i) => (
                  <li
                    key={i}
                    className="font-mono text-tag text-muted-foreground border-l-2 border-border pl-3"
                  >
                    {w.moduleId} / {w.questionId} — Score {w.score}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'style' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-3xl" data-testid="content-style">
          <article className="border border-border bg-card p-6">
            <div className="text-tag text-primary">{tr('ANZIEHEN', 'ATTRACT')}</div>
            <ul className="font-serif text-2xl leading-tight mt-4 space-y-1">
              {persona.voice.length > 0 ? (
                persona.voice.map((v) => <li key={v}>{v}</li>)
              ) : (
                <li className="text-muted-foreground text-base">{tr('Noch nichts gewählt.', 'Nothing chosen yet.')}</li>
              )}
            </ul>
          </article>
          <article className="border border-border bg-card p-6">
            <div className="text-tag text-muted-foreground">{tr('ABSTOSSEN', 'REPEL')}</div>
            <ul className="font-serif text-2xl leading-tight mt-4 space-y-1">
              {persona.avoid.length > 0 ? (
                persona.avoid.map((v) => <li key={v}>{v}</li>)
              ) : (
                <li className="text-muted-foreground text-base">{tr('Noch nichts gewählt.', 'Nothing chosen yet.')}</li>
              )}
            </ul>
          </article>
        </div>
      )}

      {tab === 'roh' && (
        <div className="space-y-12 max-w-3xl" data-testid="content-roh">
          {MODULE_ORDER.filter((mid) => isModuleVisible(state.track, mid)).map((mid) => {
            const meta = MODULE_META[mid];
            const mod = state.modules[mid];
            return (
              <section key={mid} className="space-y-4">
                <div className="border-b border-border pb-2 flex items-baseline gap-3">
                  <span className="font-mono text-tag text-primary">{meta.number}</span>
                  <h3 className="font-serif text-2xl">{meta.title}</h3>
                </div>
                {mid === 'casestudy' &&
                  (mod.caseStudies ?? []).map((cs, i) => (
                    <div key={i} className="space-y-2 border-l-2 border-border pl-4">
                      <div className="font-mono text-tag text-muted-foreground">CS {String(i + 1).padStart(2, '0')}</div>
                      {Object.entries(cs).map(
                        ([k, v]) =>
                          v && (
                            <div key={k}>
                              <div className="font-mono text-tag text-muted-foreground">{k}</div>
                              <p className="text-sm leading-relaxed">{v}</p>
                            </div>
                          ),
                      )}
                    </div>
                  ))}
                {mid === 'style' && (
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-tag text-muted-foreground">{tr('ANZIEHEN', 'ATTRACT')}: </span>
                      {((mod.answers.style_attract as string[]) ?? []).map(styleLabel).join(', ') || '—'}
                    </div>
                    <div>
                      <span className="text-tag text-muted-foreground">{tr('ABSTOSSEN', 'REPEL')}: </span>
                      {((mod.answers.style_avoid as string[]) ?? []).map(styleLabel).join(', ') || '—'}
                    </div>
                  </div>
                )}
                {typeof mod.answers.columbo === 'string' && mod.answers.columbo.trim() && (
                  <div className="space-y-1">
                    <div className="text-tag text-muted-foreground">{tr('Eine Frage noch', 'One more thing')}</div>
                    <p className="text-sm leading-relaxed">{mod.answers.columbo}</p>
                  </div>
                )}
                {mid !== 'casestudy' && mid !== 'style' &&
                  QUESTIONS[mid].map((q) => {
                    const v = mod.answers[q.id];
                    if (!v || (typeof v === 'string' && !v.trim())) return null;
                    return (
                      <div key={q.id} className="space-y-1">
                        <div className="text-tag text-muted-foreground">{q.label}</div>
                        <p className="text-sm leading-relaxed">
                          {Array.isArray(v) ? v.map((x) => optionLabel(q, x)).join(', ') : optionLabel(q, v)}
                        </p>
                      </div>
                    );
                  })}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'export' && (
        <div className="max-w-2xl space-y-6">
          <ExportPanel />
          <BriefingCta onGo={() => navigate('/briefing')} />
        </div>
      )}
      </div>
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-tag text-muted-foreground">{label}</div>
      <p className="font-serif text-xl leading-snug mt-2">{value}</p>
    </div>
  );
}

function BriefingCta({ onGo, compact = false }: { onGo: () => void; compact?: boolean }) {
  if (compact) {
    return (
      <div className="border border-border bg-card px-5 py-4 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" data-testid="cta-briefing-compact">
        <p className="text-sm leading-relaxed">
          <span className="text-tag text-muted-foreground mr-2">{tr('OPTIONAL', 'OPTIONAL')}</span>
          {tr('Aus der Strategie ein Kreativ-Briefing machen: eine Seite für Fotografin, Texter oder Agentur.', 'Turn the strategy into a creative brief: one page for a photographer, a copywriter or an agency.')}
        </p>
        <button type="button" onClick={onGo} className="font-mono text-tag text-primary whitespace-nowrap hover:underline" data-testid="link-briefing">
          {tr('Weiter zum Kreativ-Briefing →', 'Continue to the creative brief →')}
        </button>
      </div>
    );
  }
  return (
    <div className="border border-border bg-card p-6 space-y-4" data-testid="cta-briefing">
      <div>
        <div className="text-tag text-muted-foreground">{tr('OPTIONAL', 'OPTIONAL')}</div>
        <h3 className="font-serif text-2xl mt-2 leading-tight">{tr('Weiter zum Kreativ-Briefing', 'Continue to the creative brief')}</h3>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          {tr('Wenn die Strategie an Fotografin, Texter oder Agentur geht: sechs Fragen, dann eine Seite zum Weitergeben. Der Rest kommt aus der Strategie.', 'When the strategy goes to a photographer, a copywriter or an agency: six questions, then one page to pass on. The rest comes from the strategy.')}
        </p>
      </div>
      <button type="button" onClick={onGo} className="font-mono text-tag text-primary hover:underline" data-testid="button-briefing-start">
        {tr('Briefing erstellen →', 'Create the brief →')}
      </button>
    </div>
  );
}
