"use client";
import { useEffect, useState } from "react";
export default function InvoicePreview({
  id,
  draft,
}: {
  id: string;
  draft: boolean;
}) {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("Generating A4 preview…");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let disposed = false,
      src = "";
    const ctrl = new AbortController();
    fetch("/api/billing/" + id + "/pdf", {
      signal: ctrl.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (
          !r.ok ||
          !r.headers.get("content-type")?.startsWith("application/pdf")
        )
          throw Error();
        const blob = await r.blob();
        if (disposed) return;
        src = URL.createObjectURL(blob);
        setUrl(src);
        setMessage(
          draft
            ? "Draft preview · Issue to archive"
            : r.headers.get("X-Archive") === "stored"
              ? "Archived in R2"
              : "Archive pending · Check R2 configuration",
        );
      })
      .catch(() => {
        if (!disposed)
          setMessage("PDF unavailable · Check billing settings and storage");
      });
    return () => {
      disposed = true;
      ctrl.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [id, draft, attempt]);
  return (
    <section className="space-y-3">
      <div className="flex gap-3 items-center text-sm text-text-secondary">
        <span role="status">{message}</span>
        {(!url || message.includes("pending")) && (
          <button
            onClick={() => {
              setMessage("Generating A4 preview…");
              setUrl("");
              retry((v) => v + 1);
            }}
          >
            Retry
          </button>
        )}
      </div>
      {url && (
        <iframe
          title="A4 invoice preview"
          src={url}
          className="w-full rounded-xl h-[85vh] bg-zinc-800"
        />
      )}
    </section>
  );
}
