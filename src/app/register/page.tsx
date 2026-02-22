"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      const r = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await r.json().catch(() => ({}));

      if (!r.ok || !data.ok) {
        setErr(data?.error === "email_taken" ? "Email уже занят" : "Ошибка регистрации");
        return;
      }

      const res = await signIn("credentials", { email, password, redirect: false });
      if (!res?.ok) {
        setErr("Аккаунт создан, но вход не удался. Попробуйте войти вручную.");
        return;
      }

      window.location.href = "/pay";
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/85 p-7 shadow-2xl backdrop-blur">
        <div className="mb-5 inline-flex rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
          Регистрация
        </div>

        <h1 className="text-3xl font-semibold text-slate-100">Создать аккаунт</h1>
        <p className="mt-2 text-sm text-slate-400">
          Пара шагов и вы получите полный доступ к трекам и разделам платформы.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <input
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-slate-100 outline-none transition focus:border-pink-500"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-slate-100 outline-none transition focus:border-pink-500"
            placeholder="Пароль (мин. 6 символов)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          <button
            className="w-full rounded-xl bg-pink-600 py-3 font-medium text-white transition hover:bg-pink-700 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? "Создаём..." : "Создать аккаунт"}
          </button>
        </form>

        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}

        <p className="mt-5 text-sm text-slate-400">
          Уже есть аккаунт?{" "}
          <Link className="font-medium text-slate-100 underline" href="/login">
            Войти
          </Link>
        </p>
      </div>
    </div>
  );
}
