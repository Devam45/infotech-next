import type { ReactNode } from "react";

/** The top of a page: its title, a line about it, and what you do first. The same on every page. */
export function PageHead({
  title,
  intro,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="bg-mist px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-16 lg:pt-20">
      <div className="mx-auto max-w-7xl">
        <h1 className="t-page max-w-[20ch] text-balance font-display">{title}</h1>
        {intro && <p className="mt-4 max-w-[60ch] text-lg text-ink-soft">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
