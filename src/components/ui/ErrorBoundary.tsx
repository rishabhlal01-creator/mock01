import { Component, type ReactNode } from 'react';
import { Button } from './Button';
import { ErrorState } from './State';

/** Last line of defence: shows a way forward instead of a blank page if a screen crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorState
        title="Something went wrong"
        description="Your saved tests are safe in this browser. Reload the page to carry on."
        action={
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
        }
      />
    );
  }
}
