"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function GestaoLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/gestao/login", { cache: "no-store" });
      const data = (await res.json()) as { authenticated?: boolean };
      if (data.authenticated) router.replace("/gestao");
    })();
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/gestao/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) {
        setError(data.error || "Falha no login.");
        return;
      }
      router.replace("/gestao");
    } catch {
      setError("Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-[#070707] px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(232,185,35,0.12),transparent_45%)]" />
      <form
        onSubmit={(e) => void onSubmit(e)}
        className="relative w-full max-w-md rounded-2xl border border-border bg-surface/90 p-6 shadow-2xl"
      >
        <p className="font-display text-2xl font-extrabold text-gold">
          Fogo na Seda
        </p>
        <h1 className="mt-1 font-display text-xl font-bold text-ink">
          Painel do comerciante
        </h1>
        <p className="mt-2 text-sm text-muted">
          Acesso restrito à operação da loja.
        </p>
        <label className="mt-6 block text-xs font-semibold uppercase tracking-wide text-muted">
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-3 text-sm text-ink outline-none focus:border-gold"
            autoFocus
          />
        </label>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={loading || !password}
          className="mt-5 w-full rounded-xl bg-gold py-3 text-sm font-bold text-black disabled:opacity-50"
        >
          {loading ? "Entrando…" : "Entrar"}
        </button>
        <Link href="/" className="mt-4 block text-center text-xs text-muted hover:text-gold">
          Voltar à loja
        </Link>
      </form>
    </div>
  );
}
