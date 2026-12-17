import { Switch, Route, Router, useLocation } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import { queryClient } from './lib/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/components/ThemeProvider';
import { SessionProvider } from '@/lib/session-store';
import { LangProvider } from '@/lib/i18n';
import { SessionHeader } from '@/components/SessionHeader';
import { SiteFooter } from '@/components/SiteFooter';
import NotFound from '@/pages/not-found';
import Welcome from '@/pages/Welcome';
import Modules from '@/pages/Modules';
import Module from '@/pages/Module';
import Report from '@/pages/Report';
import About from '@/pages/About';
import Tiny from '@/pages/Tiny';
import Trends from '@/pages/Trends';
import Briefing from '@/pages/Briefing';

function AppRouter() {
  const [location] = useLocation();
  const hideHeader = location === '/' || location === '';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {!hideHeader && <SessionHeader />}
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Welcome} />
          <Route path="/modules" component={Modules} />
          <Route path="/module/:id" component={Module} />
          <Route path="/report" component={Report} />
          <Route path="/briefing" component={Briefing} />
          <Route path="/about" component={About} />
          <Route path="/tiny" component={Tiny} />
          <Route path="/trends" component={Trends} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <SiteFooter />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SessionProvider>
          <TooltipProvider>
            <Toaster />
            <LangProvider>
              <Router hook={useHashLocation}>
                <AppRouter />
              </Router>
            </LangProvider>
          </TooltipProvider>
        </SessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
