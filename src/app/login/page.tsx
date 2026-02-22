"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl: "/tracks",
    });

    setLoading(false);

    if (!res?.ok) {
      setErr("Неверный email или пароль");
      return;
    }

    window.location.href = "/tracks";
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/85 p-7 shadow-2xl backdrop-blur">
        <div className="mb-5 inline-flex rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
          Вход в аккаунт
        </div>

        <h1 className="text-3xl font-semibold text-slate-100">Добро пожаловать</h1>
        <p className="mt-2 text-sm text-slate-400">
          Введите данные аккаунта, чтобы открыть доступ к трекам и плейлистам.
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
            placeholder="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <button
            className="w-full rounded-xl bg-pink-600 py-3 font-medium text-white transition hover:bg-pink-700 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? "Входим..." : "Войти"}
          </button>
        </form>

        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}

        <p className="mt-5 text-sm text-slate-400">
          Нет аккаунта?{" "}
          <Link className="font-medium text-slate-100 underline" href="/register">
            Регистрация
          </Link>
        </p>
      </div>
    </div>
  );
}
