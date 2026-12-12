import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  error: Error | null;
}

/** Хваща грешки при рендериране и показва приятелско съобщение вместо празен екран. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Точка за интеграция с error monitoring (напр. Sentry) — вж. docs/SECURITY.md.
    console.error('UI грешка:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;
    return (
      <div role="alert" className="container-page grid min-h-[60vh] place-items-center py-24 text-center">
        <div className="max-w-md">
          <p className="text-gradient text-5xl font-extrabold">Опа!</p>
          <h1 className="mt-4 text-2xl font-extrabold">Нещо се обърка при зареждането</h1>
          <p className="mt-3 text-fg-muted">
            Моля, презаредете страницата. Ако проблемът продължава, свържете се с нас.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 rounded-full bg-brand px-6 py-3 font-bold text-white hover:bg-brand-strong"
          >
            Презареди страницата
          </button>
        </div>
      </div>
    );
  }
}
