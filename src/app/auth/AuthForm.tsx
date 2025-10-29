"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { getRedirectForRole, useAuth, type Role } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";

const onboardingHints = [
  {
    role: "ADMIN",
    description: "Crea al primer administrador para configurar comunidad, unidades y reglas.",
  },
  {
    role: "RESIDENT",
    description: "Invita residentes desde el panel o comparte el formulario de registro.",
  },
];

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    password: "",
    role: "RESIDENT" as Role,
    unitCode: "",
    phone: "",
  });
  const { login, register } = useAuth();

  const title = mode === "login" ? "Inicia sesion en UrbaNet" : "Crea tu cuenta";
  const subtitle =
    mode === "login"
      ? "Autenticacion requerida para acceder al panel."
      : "Registra un administrador o residente. Podras asignar permisos luego.";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const sessionUser =
        mode === "login"
          ? await login({
              email: formState.email,
              password: formState.password,
            })
          : await register({
              name: formState.name,
              email: formState.email,
              password: formState.password,
              role: formState.role,
              unitCode: formState.unitCode,
              phone: formState.phone,
            });

      const redirectTo = getRedirectForRole(sessionUser.role);
      router.push(redirectTo);
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo procesar la solicitud.";
      setFeedback(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFieldChange =
    (field: keyof typeof formState) => (value: string) => {
      setFormState((prev) => ({
        ...prev,
        [field]: field === "role" ? (value as Role) : value,
      }));
    };

  return (
    <div className="rounded-3xl border bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-8 space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500">
          Acceso seguro
        </p>
        <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
        <p className="text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>

      <div className="mb-6 grid grid-cols-2 rounded-xl border bg-gray-50 p-1 text-sm dark:border-slate-800 dark:bg-slate-800/70">
        {(["login", "register"] as Mode[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setMode(item);
              setFeedback(null);
            }}
            className={cn(
              "rounded-lg px-4 py-2 font-semibold transition-all",
              mode === item
                ? "bg-white text-gray-900 shadow dark:bg-slate-900 dark:text-white"
                : "text-gray-500 dark:text-gray-400",
            )}
          >
            {item === "login" ? "Iniciar sesion" : "Registrarme"}
          </button>
        ))}
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "register" && (
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Nombre completo
              <input
                required
                type="text"
                disabled={submitting}
                value={formState.name}
                onChange={(event) => handleFieldChange("name")(event.target.value)}
                placeholder="Ej. Andrea Salazar"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Rol solicitado
              <select
                value={formState.role}
                disabled={submitting}
                onChange={(event) => handleFieldChange("role")(event.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="RESIDENT">Residente</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Unidad (opcional)
              <input
                type="text"
                disabled={submitting}
                value={formState.unitCode}
                onChange={(event) => handleFieldChange("unitCode")(event.target.value)}
                placeholder="Torre A - 302"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Telefono
              <input
                type="tel"
                disabled={submitting}
                value={formState.phone}
                onChange={(event) => handleFieldChange("phone")(event.target.value)}
                placeholder="+51 900 000 000"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>
        )}
        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
          Correo
          <input
            required
            type="email"
            autoComplete="username"
            disabled={submitting}
            value={formState.email}
            onChange={(event) => handleFieldChange("email")(event.target.value)}
            placeholder="tu@urbanet.com"
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
          />
        </label>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
          Password
          <input
            required
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            disabled={submitting}
            value={formState.password}
            onChange={(event) => handleFieldChange("password")(event.target.value)}
            placeholder="Ingresa un password seguro"
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
          />
        </label>

        {feedback && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
            {feedback}
          </p>
        )}

        <Button type="submit" className="h-11 w-full text-base" disabled={submitting}>
          {submitting ? "Procesando..." : mode === "login" ? "Ingresar" : "Crear cuenta"}
        </Button>
      </form>

      <div className="mt-8 rounded-2xl border bg-gray-50 p-5 text-sm dark:border-slate-800 dark:bg-slate-900/60">
        <p className="font-semibold text-gray-900 dark:text-gray-100">Checklist inicial</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {onboardingHints.map((hint) => (
            <div key={hint.role} className="rounded-xl border bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500">{hint.role}</p>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{hint.description}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          La primera persona que se registre puede crearse como ADMIN y luego invitar residentes.
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
        Volver a{" "}
        <Link href="/" className="font-semibold text-gray-900 underline dark:text-gray-100">
          la pagina principal
        </Link>
      </p>
    </div>
  );
}
