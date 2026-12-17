import { Button } from '@/components/ui/button';
import { Download, FileJson, Printer } from 'lucide-react';
import { useSession } from '@/lib/session-store';
import { exportMarkdown, exportJSON } from '@/lib/export';
import { tr } from '@/lib/i18n';

export function ExportPanel() {
  const { state } = useSession();

  return (
    <div className="border border-border bg-card p-6 space-y-5" data-testid="panel-export">
      <div>
        <div className="text-tag text-muted-foreground">EXPORT</div>
        <h3 className="font-serif text-2xl mt-2 leading-tight">{tr('Den Report mitnehmen', 'Take the report with you')}</h3>
        <p className="text-sm text-muted-foreground mt-2">
          {tr('Alles bleibt in deinem Browser. Bei Reload weg. PDF zum Weitergeben, Markdown zum Weiterbearbeiten, JSON für späteren Import.', 'Everything stays in your browser and is gone on reload. PDF for passing on, Markdown for editing, JSON for importing later.')}
        </p>
      </div>

      <Button type="button" onClick={() => window.print()} className="w-full" data-testid="button-export-print">
        <Printer className="h-4 w-4 mr-2" />
        {tr('Drucken oder als PDF sichern', 'Print or save as PDF')}
      </Button>
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => exportMarkdown(state)}
          className="flex-1 border-border"
          data-testid="button-export-markdown"
        >
          <Download className="h-4 w-4 mr-2" />
          Markdown (.md)
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => exportJSON(state)}
          className="flex-1 border-border"
          data-testid="button-export-json"
        >
          <FileJson className="h-4 w-4 mr-2" />
          JSON (.json)
        </Button>
      </div>
    </div>
  );
}
