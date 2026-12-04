"use client";

import { useState } from "react";

const ORIGIN =
  "https://batam-go-app-git-staging-batam-go.vercel.app";

const LISTING =
  "b1310000-0000-4000-8000-000000000001";

const PHOTO =
  "b1310000-0000-4000-8000-000000000011";

type Result = {
  test: string;
  expected: string;
  actual: number;
  pass: boolean;
};

export default function PhotoTestPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function runTests() {
    if (window.location.origin !== ORIGIN) return;

    setBusy(true);
    setResults([]);
    setMessage("Menjalankan pengujian keamanan...");

    const report: Result[] = [];

    try {
      const session = await fetch(
        "/api/cabuci-account-auth",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ action: "session" })
        }
      );

      const account = await session.json();

      if (!session.ok || !account.ok) {
        throw new Error(
          "Silakan login menggunakan akun Email OTP pengujian."
        );
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1200;

      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error("Canvas unavailable.");

      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, 1600, 1200);
      ctx.fillStyle = "#0891b2";
      ctx.textAlign = "center";
      ctx.font = "bold 100px Arial";
      ctx.fillText("CABUCI", 800, 550);
      ctx.font = "48px Arial";
      ctx.fillText("Secure Photo Test", 800, 650);

      const image = await new Promise<Blob | null>(
        resolve => canvas.toBlob(resolve, "image/png")
      );

      if (!image) throw new Error("Image unavailable.");

      const headers = {
        "Content-Type": "image/png",
        "x-cabuci-action": "upload",
        "x-cabuci-listing-id": LISTING,
        "x-cabuci-photo-id": PHOTO,
        "x-cabuci-position": "1"
      };

      async function test(
        name: string,
        expected: number,
        options: RequestInit,
        expectedState?: string
      ) {
        const response = await fetch(
          "/api/cabuci-photo-upload",
          options
        );

        const data = await response.json().catch(() => null);

        report.push({
          test: name,
          expected: String(expected),
          actual: response.status,
          pass: response.status === expected &&
            (!expectedState ||
              (data?.ok === true &&
               data?.state === expectedState &&
               data?.photo_id === PHOTO))
        });

        setResults([...report]);
      }

      await test("Guest upload blocked", 401, {
        method: "POST",
        credentials: "omit",
        headers,
        body: image
      });

      await test("Invalid image format blocked", 415, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "text/plain"
        },
        body: "CABUCI TEST"
      });

      await test("Fake image blocked", 415, {
        method: "POST",
        headers,
        body: "NOT A REAL IMAGE"
      });

      await test("Sixth photo blocked", 400, {
        method: "POST",
        headers: {
          ...headers,
          "x-cabuci-position": "6"
        },
        body: image
      });

      await test("Duplicate slot blocked", 409, {
        method: "POST",
        headers: {
          ...headers,
          "x-cabuci-photo-id": crypto.randomUUID()
        },
        body: image
      });

      await test("Attached photo recovery protected", 200, {
        method: "POST",
        headers: {
          "x-cabuci-action": "recover",
          "x-cabuci-listing-id": LISTING,
          "x-cabuci-photo-id": PHOTO
        }
      }, "attached");

      const passed = report.filter(r => r.pass).length;

      setMessage(
        passed === report.length
          ? "PASS - 6/6 SECURITY TESTS"
          : "REVIEW REQUIRED - " +
            passed + "/" + report.length + " PASS"
      );

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Pengujian gagal."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{
      maxWidth: 540,
      margin: "40px auto",
      padding: 24,
      fontFamily: "Arial, sans-serif"
    }}>
      <h1 style={{fontSize: 30, fontWeight: 800}}>
        CABUCI
      </h1>

      <p style={{color: "#64748b", marginBottom: 24}}>
        Automated Security Test - Staging
      </p>

      <button
        onClick={runTests}
        disabled={busy}
        style={{
          width: "100%",
          background: "#0891b2",
          color: "white",
          borderRadius: 16,
          padding: 16,
          fontWeight: 700,
          opacity: busy ? 0.6 : 1
        }}
      >
        {busy ? "Memproses..." : "Run All Security Tests"}
      </button>

      <div style={{
        marginTop: 20,
        fontWeight: 700,
        color: "#0f172a"
      }}>
        {message}
      </div>

      {results.map((r, i) => (
        <div key={i} style={{
          background: "#f1f5f9",
          padding: 14,
          marginTop: 10,
          borderRadius: 12
        }}>
          <strong style={{
            color: r.pass ? "#15803d" : "#dc2626"
          }}>
            {r.pass ? "PASS" : "FAIL"}
          </strong>
          {" - "}{r.test}
          <div style={{
            fontSize: 13,
            color: "#64748b",
            marginTop: 5
          }}>
            Expected: {r.expected} |
            Actual: {r.actual}
          </div>
        </div>
      ))}

      {results.length > 0 && (
        <button
          onClick={() => navigator.clipboard.writeText(
            JSON.stringify({
              message,
              results
            }, null, 2)
          )}
          style={{
            marginTop: 20,
            width: "100%",
            padding: 14,
            borderRadius: 12,
            border: "1px solid #94a3b8"
          }}
        >
          Copy Test Results
        </button>
      )}
    </main>
  );
}
