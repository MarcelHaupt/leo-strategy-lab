import { Link } from 'wouter';
import { MHMark } from '@/components/Logo';
import { LeoWordmark } from '@/components/LeoWordmark';
import { tr } from '@/lib/i18n';

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 md:py-24">
      <article className="space-y-10">
        <MHMark className="h-16 w-16 text-foreground" />

        <div>
          <div className="text-tag text-muted-foreground">{tr('ÜBER DAS LAB', 'ABOUT THE LAB')}</div>
          <h1 className="font-serif text-5xl md:text-7xl leading-[0.9] mt-2 tracking-tight">
            {tr('Was ist das', 'What is the')}
            <br />
            <span className="italic text-primary">Strategy Lab?</span>
          </h1>
        </div>

        <div className="font-serif text-xl md:text-2xl leading-relaxed space-y-6 max-w-prose">
          <p>
            {tr('Ich bin Marcel, Fotograf und Creative Director aus Wuppertal. Vor jedem guten Foto, jeder Kampagne, jedem Format steht dieselbe Frage:', 'I am Marcel, photographer and creative director from Wuppertal. Every good photo, every campaign, every format starts with the same question:')}{' '}
            <em>{tr('Was willst du wirklich sagen?', 'What do you really want to say?')}</em>
          </p>
        </div>

        {/* LEO Manifest */}
        <section
          className="border-t border-border pt-12 space-y-10"
          data-testid="section-leo-manifest"
        >
          <div>
            <LeoWordmark className="w-full max-w-xl text-primary" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-border">
            <div className="bg-card p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-tag text-foreground">
                  LISTEN
                </span>
                <span className="font-mono text-tag text-primary">P05</span>
              </div>
              <p className="font-serif text-lg leading-snug">
                {tr('Erst zuhören. Was deine Leute in die Kommentare schreiben, was sie in den DMs fragen, worüber sie sich aufregen. Bevor ich eine Idee habe.', 'Listen first. What your people write in the comments, what they ask in the DMs, what annoys them. Before I have an idea.')}
              </p>
              <p className="font-mono text-tag text-muted-foreground border-t border-border pt-3">
                P05 — LISTEN FIRST
              </p>
            </div>
            <div className="bg-card p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-tag text-foreground">
                  ELEVATE
                </span>
              </div>
              <p className="font-serif text-lg leading-snug">
                {tr('Dann das Beste rausholen. Für die Plattform gemacht, nicht von einer Kampagne runtergeschnitten. Was es nicht wert ist, gepostet zu werden, drehen wir nicht.', 'Then bring out the best. Made for the platform, not cut down from a campaign. If it is not worth posting, we do not shoot it.')}
              </p>
              <p className="font-mono text-tag text-muted-foreground border-t border-border pt-3">
                {tr('FÜR DIE PLATTFORM', 'MADE FOR THE PLATFORM')}
              </p>
            </div>
            <div className="bg-card p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-tag text-foreground">OWN</span>
              </div>
              <p className="font-serif text-lg leading-snug">
                {tr('Dann stehen wir dafür ein. Für das Format, für die Geschichte, für das Ergebnis. Auch wenn es mal nicht läuft.', 'Then we stand by it. The format, the story, the result. Even when it does not work out.')}
              </p>
              <p className="font-mono text-tag text-muted-foreground border-t border-border pt-3">
                {tr('VERANTWORTUNG', 'ACCOUNTABILITY')}
              </p>
            </div>
          </div>

          <p className="font-serif italic text-xl md:text-2xl leading-relaxed text-foreground/90 max-w-2xl">
            {tr('Ich bin dein Sparringspartner für Social. Ich stelle die unbequemen Fragen, damit deine Geschichte trägt.', 'I am your sparring partner for social. I ask the uncomfortable questions so your story holds up.')}
          </p>
        </section>

        <div className="font-serif text-xl md:text-2xl leading-relaxed space-y-6 max-w-prose border-t border-border pt-12">
          <p>
            {tr('Dieses Lab ist mein Werkzeugkasten: acht Module mit Fragen, wie gute Texter und Strateginnen sie stellen, sortiert nach dem, was auf Social heute funktioniert.', 'This lab is my toolbox: eight modules with the questions good copywriters and strategists ask, sorted by what works on social today.')}
          </p>
          <p>
            {tr(
              'Du füllst es aus, ich werte aus. Im Briefing-Call haben wir keinen leeren Tisch mehr, sondern eine Persona, fünf Hooks und drei Formate, mit denen wir sofort produzieren können.',
              'You fill it in, I evaluate. In the briefing call we no longer start with an empty table, but with a persona, five hooks and three formats we can produce right away.',
            )}
          </p>
          <p>
            {tr('Es dauert 30 bis 60 Minuten. Antworte schnell. Du kannst jederzeit zurückkommen. Am Ende exportierst du deinen Report. Der Rest passiert zwischen uns.', 'It takes 30 to 60 minutes. Answer fast. You can come back any time. At the end you export your report. The rest happens between us.')}
          </p>
        </div>

        <div className="border-t border-border pt-6">
          <p className="font-mono text-tag text-foreground">— LEO</p>
        </div>

        {/* Über die Tracks */}
        <section
          className="border-t border-border pt-12 space-y-4"
          data-testid="section-tracks"
        >
          <div className="text-tag text-muted-foreground">{tr('ÜBER DIE TRACKS', 'ABOUT THE TRACKS')}</div>
          <p className="font-serif text-2xl md:text-3xl leading-snug">
            {tr('Vier Wege durch das Lab — je nachdem, was du baust.', 'Four ways through the lab, depending on what you are building.')}
          </p>
          <ul className="text-sm md:text-base text-foreground/85 leading-relaxed space-y-2 list-none">
            <li><span className="font-mono text-tag text-primary">01 / FB</span> <span className="font-serif italic">Founder Brand</span> · {tr('für Solos, Coaches, Personal Brands.', 'for solo founders, coaches, personal brands.')}</li>
            <li><span className="font-mono text-tag text-primary">02 / PL</span> <span className="font-serif italic">Product Launch</span> · {tr('wenn etwas Neues live geht.', 'when something new goes live.')}</li>
            <li><span className="font-mono text-tag text-primary">03 / AS</span> <span className="font-serif italic">Agency / Studio</span> · {tr('für Dienstleister mit Cases.', 'for service providers with cases.')}</li>
            <li><span className="font-mono text-tag text-primary">04 / BR</span> <span className="font-serif italic">Brand Refresh</span> · {tr('etablierte Marken, die sich neu sortieren.', 'established brands sorting themselves out anew.')}</li>
          </ul>
          <p className="font-mono text-xs text-muted-foreground">
            {tr('Wähl deinen Track auf der Startseite. Du kannst ihn später wechseln.', 'Pick your track on the start page. You can switch it later.')}
          </p>
        </section>

        {/* Kontakt */}
        <section
          className="border-t border-border pt-12 space-y-4"
          data-testid="section-contact"
        >
          <div className="text-tag text-muted-foreground">{tr('KONTAKT', 'CONTACT')}</div>
          <p className="font-serif text-2xl md:text-3xl leading-snug">
            Marcel Haupt — Creative Athlete
          </p>
          <div className="font-mono text-sm text-foreground space-y-1">
            <a
              href="mailto:info@marcelhaupt.com"
              className="block hover:text-primary"
              data-testid="link-contact-email"
            >
              info@marcelhaupt.com
            </a>
            <a
              href="tel:+491627083570"
              className="block hover:text-primary"
              data-testid="link-contact-phone"
            >
              +49 162 7083570
            </a>
          </div>
        </section>

        <div className="border-t border-border pt-8">
          <Link href="/" data-testid="link-start">
            <a className="font-mono uppercase text-sm text-primary hover:underline">
              {tr('Loslegen →', 'Get started →')}
            </a>
          </Link>
        </div>
      </article>
    </div>
  );
}
