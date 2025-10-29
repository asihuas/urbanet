"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthForm } from "./AuthForm";
import { getRedirectForRole, useAuth } from "@/components/auth/AuthProvider";

export default function AuthPage() {
  const router = useRouter();
  const { user, initializing } = useAuth();

  useEffect(() => {
    if (!initializing && user) {
      const redirectTo = getRedirectForRole(user.role);
      router.replace(redirectTo);
    }
  }, [initializing, router, user]);

  if (!initializing && user) {
    return (
      <div className="rounded-3xl border bg-white p-8 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-gray-500 dark:text-gray-400">Ya tienes una sesion activa. Redirigiendo...</p>
      </div>
    );
  }

  return <AuthForm />;
}

