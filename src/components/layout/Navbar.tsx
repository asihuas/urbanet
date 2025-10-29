import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModeToggle } from "@/components/theme/ModeToggle";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSidebar } from "./SidebarContext";

export function Navbar() {
  const { toggleSidebar } = useSidebar();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { user, logout, initializing } = useAuth();
  const panelHref = user
    ? user.role === "ADMIN" || user.role === "SUPERADMIN"
      ? "/admin"
      : "/residente"
    : "/dashboard";

  const handleLogout = () => {
    setLoading(true);
    logout();
    router.push("/auth");
    router.refresh();
    setLoading(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Abrir menu de navegacion"
            onClick={toggleSidebar}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border bg-white text-gray-700 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-gray-100 dark:hover:bg-slate-800 md:hidden"
          >
            <Menu className="size-5" />
          </button>
          <Link href="/" className="text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            UrbaNet
          </Link>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <ModeToggle />
          {user ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{user.name}</p>
                <p className="text-xs uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500">
                  {user.role === "ADMIN" || user.role === "SUPERADMIN" ? "Admin" : "Residente"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} disabled={loading || initializing}>
                {loading ? "Saliendo..." : "Salir"}
              </Button>
            </>
          ) : (
            <>
              <Button asChild className="hidden md:inline-flex">
                <Link href={panelHref}>Ir al panel</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth">Ingresar</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
