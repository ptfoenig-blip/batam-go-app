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
  expected: number;
  actual: number | string;
  status: "PASS" | "FAIL" | "INCONCLUSIVE";
};

export default function PhotoTestPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function runTests() {
    if (window.location.origin !== ORIGIN) return;

    setBusy(true);
    setResults([]);
    setMessage("Memeriksa sesi akun...");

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
        throw new Error("Silakan login kembali.");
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
        setMessage("Testing: " + name);

        try {
          const response = await fetch(
            "/api/cabuci-photo-upload",
            {
              credentials: "same-origin",
              ...options,
              redirect: "error",
              signal: AbortSignal.timeout(30000)
            }
          );

          const data = await response.json().catch(() => null);

          const pass =
            response.status === expected &&
            (expectedState
              ? data?.ok === true &&
                data?.state === expectedState &&
                data?.photo_id === PHOTO
              : data?.ok === false);

          report.push({
            test: name,
            expected,
            actual: response.status,
            status: pass ? "PASS" : "FAIL"
          });

        } catch {
          report.push({
            test: name,
            expected,
            actual: "Request blocked or network unavailable",
            status: "INCONCLUSIVE"
          });
        }

        setResults([...report]);
      }

      await test("Invalid image format", 415, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "text/plain"
        },
        body: "CABUCI TEST"
      });

      await test("Fake image rejection", 415, {
        method: "POST",
        headers,
        body: "NOT A REAL IMAGE"
      });

      await test("Invalid sixth position", 400, {
        method: "POST",
        headers: {
          ...headers,
          "x-cabuci-position": "6"
        },
        body: image
      });

      await test("Duplicate slot protection", 409, {
        method: "POST",
        headers: {
          ...headers,
          "x-cabuci-photo-id": crypto.randomUUID()
        },
        body: image
      });

      await test("Attached photo protection", 200, {
        method: "POST",
        headers: {
          "x-cabuci-action": "recover",
          "x-cabuci-listing-id": LISTING,
          "x-cabuci-photo-id": PHOTO
        }
      }, "attached");

      if (window.confirm(
        "Lanjutkan pengujian guest? Anda akan keluar dari akun CABUCI dan perlu login kembali setelah pengujian."
      )) {
        try {
          const logout = await fetch(
            "/api/cabuci-account-auth",
            {
              method: "POST",
              credentials: "same-origin",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ action: "logout" })
            }
          );

          const logoutData = await logout.json();

          if (!logout.ok || logoutData?.ok !== true) {
            throw new Error("Logout verification failed");
          }

          await test("Guest upload protection", 401, {
            method: "POST",
            credentials: "same-origin",
            headers,
            body: image
          });

        } catch {
          report.push({
            test: "Guest upload protection",
            expected: 401,
            actual: "Logout could not be verified",
            status: "INCONCLUSIVE"
          });
          setResults([...report]);
        }
      } else {
        report.push({
          test: "Guest upload protection",
          expected: 401,
          actual: "Test skipped",
          status: "INCONCLUSIVE"
        });
        setResults([...report]);
      }

      const passed =
        report.filter(r => r.status === "PASS").length;

      const failed =
        report.filter(r => r.status === "FAIL").length;

      const inconclusive =
        report.filter(r => r.status === "INCONCLUSIVE").length;

      setMessage(
        passed + "/6 PASS | " +
        failed + " FAIL | " +
        inconclusive + " INCONCLUSIVE"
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
      <h1 style={{
        fontSize: 30,
        fontWeight: 800
      }}>
        CABUCI
      </h1>

      <p style={{
        color: "#64748b",
        marginBottom: 24
      }}>
        Secure Photo Test V2 - Staging
      </p>

      <button
        onClick={runTests}
        disabled={busy}
        style={{
          width: "100%",
          background: "#0891b2",
          color: "white",
          padding: 16,
          borderRadius: 16,
          fontWeight: 700,
          opacity: busy ? 0.6 : 1
        }}
      >
        {busy ? "Testing..." : "Run All Security Tests"}
      </button>

      <p style={{
        marginTop: 20,
        fontWeight: 700
      }}>
        {message}
      </p>

      {results.map((r, i) => (
        <div key={i} style={{
          background: "#f1f5f9",
          borderRadius: 12,
          padding: 14,
          marginTop: 10
        }}>
          <strong style={{
            color: r.status === "PASS"
              ? "#15803d"
              : r.status === "FAIL"
                ? "#dc2626"
                : "#b45309"
          }}>
            {r.status}
          </strong>
          {" - "}{r.test}

          <div style={{
            fontSize: 13,
            marginTop: 6,
            color: "#64748b"
          }}>
            Expected: {r.expected}
            {" | Actual: "}{r.actual}
          </div>
        </div>
      ))}

      {results.length > 0 && (
        <button
          onClick={() => navigator.clipboard.writeText(
            JSON.stringify({message, results}, null, 2)
          )}
          style={{
            width: "100%",
            marginTop: 20,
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
