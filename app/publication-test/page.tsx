"use client";

import { useState } from "react";

const LISTING_ID =
  "4c31d6a1-f61d-4a10-b74b-000a384eafe0";

export default function PublicationTest() {
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState("");

  async function runTest() {
    if (busy || !confirmed) return;

    setBusy(true);
    setResult("Checking session...");

    const report: Record<string, unknown> = {
      revision: "V131_PUBLICATION_GATEWAY_TEST",
      listing_id: LISTING_ID
    };

    try {
      const session = await fetch(
        "/api/cabuci-account-auth",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "session"
          }),
          cache: "no-store"
        }
      );

      const sessionData = await session.json()
        .catch(() => null);

      report.session_http = session.status;
      report.session_ok = sessionData?.ok === true;
      report.account_available =
        Boolean(sessionData?.account?.id);

      setResult(JSON.stringify(report, null, 2));

      if (!session.ok || sessionData?.ok !== true) {
        report.outcome = "SESSION_FAILED";
        return;
      }

      const response = await fetch(
        "/api/cabuci-listing-publish",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "publish",
            listing_id: LISTING_ID,
            confirm: true
          }),
          cache: "no-store"
        }
      );

      const data = await response.json()
        .catch(() => null);

      report.publication_http = response.status;
      report.publication_response = data;

      report.outcome =
        response.ok &&
        data?.ok === true &&
        data?.status === "published" &&
        data?.listing_id === LISTING_ID
          ? "PASS"
          : "PUBLICATION_FAILED";

    } catch (error) {
      report.outcome = "NETWORK_FAILED";
      report.error =
        error instanceof Error
          ? error.message
          : "Unknown error";
    } finally {
      setResult(JSON.stringify(report, null, 2));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">
        CABUCI Publication Test
      </h1>

      <div className="rounded-xl border p-4">
        <p className="font-bold">
          CABUCI Publication Test
        </p>
        <p>Rp250.000</p>
        <p>Elektronik - Batam Kota</p>
        <p>2 existing photos</p>
        <p className="mt-2 text-xs">
          Staging test only.
        </p>
      </div>

      <label className="flex items-start gap-3 rounded-xl border p-4">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={busy}
          onChange={e =>
            setConfirmed(e.target.checked)
          }
        />
        <span>
          Saya menyetujui penerbitan iklan
          pengujian ini di staging.
        </span>
      </label>

      <button
        type="button"
        disabled={!confirmed || busy}
        onClick={() => void runTest()}
        className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white disabled:opacity-40"
      >
        {busy ? "Testing..." : "Run Publication Test"}
      </button>

      {result && (
        <>
          <pre className="overflow-auto whitespace-pre-wrap break-all rounded-xl bg-slate-900 p-4 text-xs text-white">
            {result}
          </pre>
          <button
            type="button"
            onClick={() =>
              void navigator.clipboard.writeText(result)
            }
            className="w-full rounded-xl border p-3 font-bold"
          >
            Copy JSON Result
          </button>
        </>
      )}
    </main>
  );
}
