"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearOfflineData } from "@/lib/api-client";
import { authClient } from "@/lib/auth/client";

type Mode = "sign-in" | "sign-up" | "forgot" | "reset";
type AuthError = { code?: string; status?: number; message?: string } | null | undefined;

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Неверная почта или пароль",
  USER_ALREADY_EXISTS: "Аккаунт с этой почтой уже есть. Войдите в него",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Аккаунт с этой почтой уже есть. Войдите в него",
  INVALID_EMAIL: "Проверьте адрес почты",
  PASSWORD_TOO_SHORT: "Пароль должен быть не короче 8 символов",
  PASSWORD_TOO_LONG: "Пароль слишком длинный",
  INVALID_TOKEN: "Ссылка устарела. Запросите новую",
};
function explain(e: AuthError): string {
  if (e?.code && MESSAGES[e.code]) return MESSAGES[e.code];
  if (e?.status === 429) return "Слишком много попыток. Подождите минуту";
  return "Не получилось. Проверьте интернет и попробуйте ещё раз";
}

const TEXT: Record<Mode, { title: string; submit: string }> = {
  "sign-in": { title: "Вход", submit: "Войти" },
  "sign-up": { title: "Регистрация", submit: "Создать аккаунт" },
  forgot: { title: "Сброс пароля", submit: "Отправить ссылку" },
  reset: { title: "Новый пароль", submit: "Сохранить пароль" },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Nobody is signed in here, so nothing of a previous account may stay in the offline cache.
  useEffect(() => void clearOfflineData(), []);

  async function run(action: () => Promise<{ error: AuthError }>, done: () => void) {
    setBusy(true);
    setError("");
    try {
      const { error } = await action();
      if (error) setError(explain(error));
      else return done();
    } catch (e) {
      // The SDK throws HTTP errors and keeps the server answer in `error`
      setError(explain((e as { error?: AuthError }).error ?? (e as AuthError)));
    }
    setBusy(false);
  }
  const enter = () => window.location.assign("/");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "");
    const email = get("email").trim();
    const password = get("password");
    if (mode === "sign-in") return run(() => authClient.signIn.email({ email, password }), enter);
    if (mode === "sign-up") return run(() => authClient.signUp.email({ email, password, name: get("name").trim() }), enter);
    if (mode === "forgot") {
      return run(
        () => authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/auth/reset-password` }),
        () => {
          setBusy(false);
          setNotice("Если такой аккаунт есть, на почту придёт ссылка. Она действует один час.");
        },
      );
    }
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return setError(MESSAGES.INVALID_TOKEN);
    return run(() => authClient.resetPassword({ newPassword: password, token }), () => window.location.assign("/auth/sign-in"));
  }

  const withPassword = mode !== "forgot";
  const withEmail = mode !== "reset";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="panel overflow-hidden rounded-3xl">
      <div className="bg-card px-6 text-ink pb-6 pt-8">
        <p className="font-display text-3xl font-bold tracking-tight">Listory</p>
        <p className="mt-1">Все ваши списки в одном месте</p>
      </div>
      <div className="p-6">
        <h1 className="mb-4 font-display text-xl font-semibold">{TEXT[mode].title}</h1>
        {notice ? (
          <p role="status">{notice}</p>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            {mode === "sign-up" && (
              <label className="grid gap-1.5"><span className="text-sm font-medium">Имя</span>
                <input className="field" name="name" required autoComplete="name" maxLength={100} />
              </label>
            )}
            {withEmail && (
              <label className="grid gap-1.5"><span className="text-sm font-medium">Почта</span>
                <input className="field" name="email" type="email" required autoComplete="email" />
              </label>
            )}
            {withPassword && (
              <label className="grid gap-1.5"><span className="text-sm font-medium">Пароль{mode !== "sign-in" && ", от 8 символов"}</span>
                <input className="field" name="password" type="password" required minLength={mode === "sign-in" ? undefined : 8} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} />
              </label>
            )}
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button className="btn btn-main" disabled={busy}>{TEXT[mode].submit}</button>
          </form>
        )}
        {(mode === "sign-in" || mode === "sign-up") && (
          <button type="button" className="btn btn-soft mt-3 w-full" disabled={busy}
            onClick={() => run(() => authClient.signIn.social({ provider: "google", callbackURL: window.location.origin }), () => {})}>
            <GoogleMark />Продолжить с Google
          </button>
        )}
        <nav className="mt-5 flex flex-wrap justify-between gap-3 text-sm [&_a]:underline [&_a]:underline-offset-4">
          {mode === "sign-in" ? (
            <><Link href="/auth/sign-up">Создать аккаунт</Link><Link href="/auth/forgot-password">Забыли пароль?</Link></>
          ) : (
            <Link href="/auth/sign-in">Вернуться ко входу</Link>
          )}
        </nav>
      </div>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.400 13.700 17.700 9.500 24 9.500z" />
      <path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z" />
      <path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z" />
      <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z" />
    </svg>
  );
}
