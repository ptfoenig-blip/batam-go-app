"use client";

import { useState } from "react";

export default function PhotoTestPage() {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  async function runTest() {
    setBusy(true);
    setResult("Memeriksa sesi akun...");

    try {
      const session = await fetch("/api/cabuci-account-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "session" })
      });

      const account = await session.json();

      if (!session.ok || !account.ok) {
        throw new Error("Silakan login menggunakan Email OTP.");
      }

      setResult("Memproses foto pengujian...");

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

      const photo = await new Promise<Blob | null>(
        resolve => canvas.toBlob(resolve, "image/png")
      );

      if (!photo) throw new Error("Foto tidak tersedia.");

      setResult("Mengunggah foto secara aman...");

      const response = await fetch("/api/cabuci-photo-upload", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "image/png",
          "x-cabuci-action": "upload",
          "x-cabuci-listing-id":
            "b1310000-0000-4000-8000-000000000001",
          "x-cabuci-photo-id":
            "b1310000-0000-4000-8000-000000000011",
          "x-cabuci-position": "1"
        },
        body: photo
      });

      const data = await response.json();

      setResult(JSON.stringify({
        http_status: response.status,
        ...data
      }, null, 2));

    } catch (error) {
      setResult(error instanceof Error
        ? error.message
        : "Pengujian gagal.");
    } finally {
      setBusy(false);
    }
  }

  if (typeof window !== "undefined" &&
      window.location.origin !==
      "https://batam-go-app-git-staging-batam-go.vercel.app") {
    return null;
  }

  return (
    <main style={{
      maxWidth: 480,
      margin: "40px auto",
      padding: 24,
      fontFamily: "Arial, sans-serif"
    }}>
      <h1 style={{ fontSize: 28, fontWeight: 800 }}>
        CABUCI
      </h1>
      <p style={{ color: "#64748b", marginBottom: 24 }}>
        Secure Photo Test — Staging
      </p>
      <button
        disabled={busy}
        onClick={runTest}
        style={{
          width: "100%",
          padding: 16,
          borderRadius: 16,
          background: "#0891b2",
          color: "#fff",
          fontWeight: 700,
          opacity: busy ? 0.6 : 1
        }}
      >
        {busy ? "Memproses..." : "Test Secure Photo Upload"}
      </button>
      <pre style={{
        marginTop: 24,
        padding: 16,
        borderRadius: 12,
        background: "#f1f5f9",
        color: "#0f172a",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere"
      }}>{result || "Siap untuk pengujian."}</pre>
    </main>
  );
}
