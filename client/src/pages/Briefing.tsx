import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LeoComment } from '@/components/LeoComment';
import { useSession, emptyBriefing } from '@/lib/session-store';
import { briefingQuestions, briefingChecks, buildBriefing, exportBriefingMarkdown, type BriefingSection } from '@/lib/briefing';
import type { BriefingAnswers } from '@/lib/types';
import { tr } from '@/lib/i18n';

export default function Briefing() {
  const { state, dispatch } = useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (state.startedAt === 0) navigate('/');
  }, [state.startedAt, navigate]);

  const b = state.briefing ?? emptyBriefing();
  const set = (id: keyof BriefingAnswers, value: string) => dispatch({ type: 'setBriefing', patch: { [id]: value } });
  const questions = briefingQuestions();
  const checks = briefingChecks(state, b);
  const doc = buildBriefing(state, b);
  const open = doc.sections.filter((s) => s.missing).length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      {/* Kopf */}
      <div className="border-b border-border pb-10 mb-10 print:hidden">
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="font-mono text-tag text-muted-foreground hover:text-foreground inline-flex items-center gap-2"
          data-testid="link-back-report"
        >
          <ArrowLeft className="h-3 w-3" /> {tr('Zurück zum Strategiepapier', 'Back to the strategy paper')}
        </button>
        <div className="text-tag text-muted-foreground mt-6">{tr('KREATIV-BRIEFING · OPTIONAL', 'CREATIVE BRIEF · OPTIONAL')}</div>
        <h1 className="font-serif text-5xl md:text-6xl leading-[0.95] mt-2 tracking-tight" data-testid="text-briefing-title">
          {tr('Aus der Strategie wird ein Auftrag', 'The strategy becomes a brief')}
        </h1>
        <p className="text-base text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          {tr(
            'Die Strategie steht. Hier wird daraus eine Seite für die Kreation, für Fotografin, Texter oder Agentur. Was LEO schon weiß, kommt automatisch rein. Sechs Fragen fehlen noch.',
            'The strategy is done. Here it becomes one page for the creatives, for a photographer, a copywriter or an agency. What LEO already knows goes in automatically. Six questions are still missing.',
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 print:block">
        {/* Fragen */}
        <div className="lg:col-span-7 space-y-10 print:hidden" data-testid="briefing-questions">
          {questions.map((q) => (
            <section key={q.number} className="space-y-4">
              <div className="border-b border-border pb-2 flex items-baseline gap-3">
                <span className="font-mono text-tag text-primary">{q.number}</span>
                <h2 className="font-serif text-2xl leading-snug">{q.title}</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{q.hint}</p>
              {q.fields.map((f) => (
                <div key={f.id} className="space-y-2" data-testid={`field-briefing-${f.id}`}>
                  <Label htmlFor={`b-${f.id}`} className="font-sans text-sm text-foreground">
                    {f.label}
                  </Label>
                  {f.multiline ? (
                    <Textarea
                      id={`b-${f.id}`}
                      rows={3}
                      value={b[f.id]}
                      placeholder={f.placeholder}
                      onChange={(e) => set(f.id, e.target.value)}
                      className="font-sans border-border bg-card focus-visible:ring-1"
                      data-testid={`input-briefing-${f.id}`}
                    />
                  ) : (
                    <Input
                      id={`b-${f.id}`}
                      value={b[f.id]}
                      placeholder={f.placeholder}
                      onChange={(e) => set(f.id, e.target.value)}
                      className="font-sans border-border bg-card focus-visible:ring-1"
                      data-testid={`input-briefing-${f.id}`}
                    />
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>

        {/* Leo prüft + Export */}
        <aside className="lg:col-span-5 space-y-8 print:hidden">
          <div className="border border-border bg-card p-6 space-y-4" data-testid="briefing-checks">
            <div className="text-tag text-muted-foreground">{tr('LEO PRÜFT', 'LEO CHECKS')}</div>
            {checks.map((c, i) => (
              <LeoComment key={i} item={c} />
            ))}
          </div>
          <div className="border border-border bg-card p-6 space-y-4" data-testid="briefing-export">
            <div className="text-tag text-muted-foreground">EXPORT</div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {open > 0
                ? tr(`${open} ${open === 1 ? 'Punkt ist' : 'Punkte sind'} noch offen. Das Briefing geht trotzdem raus, offene Punkte stehen dann als „noch offen“ drin.`, `${open} ${open === 1 ? 'point is' : 'points are'} still open. The brief can still go out, open points will say “still open”.`)
                : tr('Alles drin. Das Briefing kann raus.', 'Everything is in. The brief can go out.')}
            </p>
            <div className="flex flex-col gap-3">
              <Button type="button" onClick={() => window.print()} data-testid="button-briefing-print">
                <Printer className="h-4 w-4 mr-2" />
                {tr('Drucken oder als PDF sichern', 'Print or save as PDF')}
              </Button>
              <Button type="button" variant="outline" className="border-border" onClick={() => exportBriefingMarkdown(state, b, false)} data-testid="button-briefing-md">
                <Download className="h-4 w-4 mr-2" />
                {tr('Briefing als Markdown', 'Brief as Markdown')}
              </Button>
              <Button type="button" variant="outline" className="border-border" onClick={() => exportBriefingMarkdown(state, b, true)} data-testid="button-briefing-md-full">
                <Download className="h-4 w-4 mr-2" />
                {tr('Briefing plus Strategiepapier', 'Brief plus strategy paper')}
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {/* Vorschau = Druckfassung */}
      <article className="print-plain mt-16 border border-border bg-card p-8 md:p-12 max-w-3xl mx-auto print:mt-0 print:border-0 print:p-0 print:max-w-none" data-testid="briefing-preview">
        <div className="text-tag text-muted-foreground print:hidden">{tr('VORSCHAU', 'PREVIEW')}</div>
        <h2 className="font-serif text-4xl leading-tight mt-2 print:mt-0">{doc.title}</h2>
        <p className="text-tag text-muted-foreground mt-2">{doc.meta.join(' · ')}</p>
        <div className="mt-8 space-y-7 print:space-y-4">
          {doc.sections.map((s) => (
            <SectionView key={s.number + s.title} s={s} />
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground mt-10 print:mt-6">
          {tr('Erstellt mit LEO Strategy Lab · listenelevateown.com', 'Made with LEO Strategy Lab · listenelevateown.com')}
        </p>
      </article>
    </div>
  );
}

function SectionView({ s }: { s: BriefingSection }) {
  const empty = !s.paras?.length && !s.bullets?.length && !s.emphasis && !s.shift;
  return (
    <section className="break-inside-avoid" data-testid={`briefing-section-${s.number}`}>
      <h3 className="font-mono text-tag text-primary">
        {s.number}. {s.title.toUpperCase()}
      </h3>
      {empty && <p className="text-sm italic text-muted-foreground mt-2">{tr('noch offen', 'still open')}</p>}
      {s.emphasis && <p className={`font-serif text-2xl leading-snug mt-2 ${s.missing ? 'italic text-muted-foreground' : ''}`}>{s.emphasis}</p>}
      {s.shift && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-3 text-sm print:grid-cols-3">
          <div>
            <div className="text-tag text-muted-foreground">{tr('HEUTE GLAUBEN SIE', 'TODAY THEY BELIEVE')}</div>
            <p className="mt-1 leading-snug">{s.shift.now}</p>
          </div>
          <div>
            <div className="text-tag text-muted-foreground">{tr('DANACH SOLLEN SIE GLAUBEN', 'AFTERWARDS THEY SHOULD BELIEVE')}</div>
            <p className="mt-1 leading-snug">{s.shift.next}</p>
          </div>
          <div>
            <div className="text-tag text-muted-foreground">{tr('UND DANN TUN SIE', 'AND THEN THEY')}</div>
            <p className="mt-1 leading-snug">{s.shift.action}</p>
          </div>
        </div>
      )}
      {s.paras?.map((p, i) => (
        <p key={i} className="text-sm leading-relaxed mt-2">{p}</p>
      ))}
      {!!s.bullets?.length && (
        <ul className="list-disc pl-5 mt-2 space-y-1 text-sm leading-relaxed">
          {s.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
