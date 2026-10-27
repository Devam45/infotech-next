"use client";

/**
 * A page section the page can live without (reviews, featured products,
 * related products). If anything inside it fails — a database hiccup, an
 * image lookup — the section disappears instead of the whole page turning
 * into the error screen.
 *
 * Both layers are needed: on the server an error inside <Suspense> only
 * swaps in the fallback (error boundaries don't run during SSR); the client
 * then re-renders the section and this boundary catches the error.
 */

import { Component, Suspense, type ReactNode } from "react";

class Boundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`[OptionalSection] ${this.props.name} hidden after an error`, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function OptionalSection({
  name,
  loading = null,
  children,
}: {
  /** For logs only. */
  name: string;
  /** Shown while the section streams in. */
  loading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Boundary name={name}>
      <Suspense fallback={loading}>{children}</Suspense>
    </Boundary>
  );
}
