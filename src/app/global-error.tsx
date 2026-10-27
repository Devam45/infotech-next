"use client";

/**
 * Last-resort screen for when the root layout itself fails (e.g. the shop
 * settings can't be read on a cold start). It replaces the whole document,
 * so it can't rely on the app's providers, dictionaries or stylesheet: the
 * few words it needs are here in all three site languages, with inline
 * styles. Every other error is handled by app/error.tsx.
 */

import { useEffect } from "react";

const LINES = [
  { lang: "en", title: "Something went wrong.", body: "Please try again in a moment." },
  { lang: "hi", title: "कुछ गड़बड़ हो गई।", body: "कृपया थोड़ी देर में फिर से कोशिश करें।" },
  { lang: "mr", title: "काहीतरी चुकले.", body: "कृपया थोड्या वेळाने पुन्हा प्रयत्न करा." },
];

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          fontFamily: "system-ui, sans-serif",
          background: "rgb(236 233 243)",
          color: "rgb(22 19 31)",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: 420 }}>
          {LINES.map(({ lang, title, body }) => (
            <section key={lang} lang={lang} style={{ marginBottom: 20 }}>
              <h1 style={{ fontSize: 22, margin: "0 0 4px" }}>{title}</h1>
              <p style={{ margin: 0, color: "rgb(78 72 96)" }}>{body}</p>
            </section>
          ))}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 8,
              minHeight: 44,
              padding: "0 24px",
              border: 0,
              borderRadius: 12,
              background: "rgb(36 87 230)",
              color: "#fff",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again · फिर से कोशिश करें · पुन्हा प्रयत्न करा
          </button>
          {error.digest && (
            <p style={{ marginTop: 24, fontSize: 13, color: "rgb(78 72 96)" }}>
              Ref: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
