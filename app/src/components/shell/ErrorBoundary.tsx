import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reloadIfStaleChunk } from '../../engine/reloadOnStaleChunk';

interface ErrorBoundaryProps {
  /** Names the mount point in the console log, e.g. "page:portfolio". */
  label: string;
  /** A change (e.g. navigating to another page) clears the error and renders the children again. */
  resetKey?: string;
  fallback: (error: Error, reset: () => void) => ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
  resetKey: string | undefined;
}

// React still needs a class to catch render errors. A scene's own bad node is
// already a FallbackNode (rule 8); this catches the shell itself, so one
// broken page shows an error card instead of blanking the app. Every catch
// is logged with its component stack: the card is not the only record.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: unknown): Pick<ErrorBoundaryState, 'error'> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  // Cleared during render, not after it: resetting in componentDidUpdate let
  // the fallback render once more for the page being navigated to.
  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(`ErrorBoundary(${this.props.label}): render failed`, error, info.componentStack);
    // A chunk from a build replaced by a newer deploy: reloading picks up the
    // new build, and the card only stays if the reload already happened.
    if (error instanceof Error) reloadIfStaleChunk(error);
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    return this.state.error === null ? this.props.children : this.props.fallback(this.state.error, this.reset);
  }
}
