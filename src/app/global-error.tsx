"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fffaf8",
          color: "#2b2b2b",
          fontFamily: "system-ui, sans-serif",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: 440 }}>
          <h1 style={{ color: "#722F37", fontSize: 28, margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ color: "#777", lineHeight: 1.6, marginTop: 12 }}>
            An unexpected error occurred while loading Wish me Invites. Please
            try again.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{
              marginTop: 20,
              border: "none",
              borderRadius: 999,
              padding: "12px 24px",
              background: "#722F37",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
