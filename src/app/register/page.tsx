"use client";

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
        setErr("Аккаунт создан, но вход не удался. Попробуй войти вручную.");
        return;
      }

      window.location.href = "/pay";
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
            Нужно зарегистрироваться, чтобы продолжить.
          </div>

          <h1 className="text-2xl font-semibold text-gray-900">Регистрация</h1>
          <p className="mt-2 text-sm text-gray-500">
            Создайте аккаунт — это займёт минуту.
          </p>

          <form onSubmit={onSubmit} className="mt-5 space-y-3">
            <input
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-900 outline-none focus:border-gray-400"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <input
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-900 outline-none focus:border-gray-400"
              placeholder="Пароль (мин 6)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
            <button
              className="w-full rounded-xl py-3 font-medium bg-pink-500 hover:bg-pink-600 text-white transition shadow-lg"
              disabled={loading}
            >
              {loading ? "Создаём..." : "Создать аккаунт"}
            </button>
          </form>

          {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

          <p className="mt-5 text-sm text-gray-600">
            Уже есть аккаунт?{" "}
            <a className="font-medium text-gray-900 underline" href="/login">
              Войти
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
