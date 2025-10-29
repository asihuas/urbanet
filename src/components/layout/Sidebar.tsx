"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSidebar } from "./SidebarContext";

type RoleFilter = "ADMIN" | "RESIDENT" | "GUEST";

type NavItem = {
  href: string;
  label: string;
  roles: RoleFilter[];
};

const navigation: NavItem[] = [
  { href: "/dashboard", label: "Dashboard general", roles: ["ADMIN", "RESIDENT", "GUEST"] },
  { href: "/admin", label: "Backoffice", roles: ["ADMIN"] },
  { href: "/residente", label: "Portal residente", roles: ["ADMIN", "RESIDENT"] },
  { href: "/reservas", label: "Reservas", roles: ["ADMIN", "RESIDENT"] },
  { href: "/anuncios", label: "Anuncios", roles: ["ADMIN", "RESIDENT", "GUEST"] },
  { href: "/pagos", label: "Cobros y pagos", roles: ["ADMIN"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, closeSidebar } = useSidebar();
  const { user } = useAuth();
  const activeRole: RoleFilter =
    user?.role === "ADMIN" || user?.role === "RESIDENT"
      ? user.role
      : user?.role === "SUPERADMIN"
        ? "ADMIN"
        : "GUEST";

  const allowedNav = navigation.filter((item) => item.roles.includes(activeRole));

  return (
    <aside
      aria-label="Navegacion principal"
      className={cn(
        "glass-panel fixed inset-y-0 left-0 z-50 w-64 transform border-r bg-white transition-transform duration-200 ease-in-out dark:border-slate-800 dark:bg-slate-900 md:static md:flex md:w-64 md:flex-col md:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <nav className="flex h-full flex-col gap-8 px-5 py-6 text-sm font-medium text-gray-500 dark:text-gray-400">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">Panel</p>
        </div>
        <ul className="flex flex-1 flex-col gap-2" role="menu">
          {allowedNav.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <li key={item.href} role="none">
                <Link
                  href={item.href}
                  role="menuitem"
                  onClick={closeSidebar}
                  className={cn(
                    "flex items-center rounded-lg px-4 py-2 text-base transition-colors",
                    isActive
                      ? "bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-white",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="rounded-lg bg-gray-50 p-4 text-sm dark:bg-slate-800">
          <p className="font-semibold text-gray-900 dark:text-white">Necesitas ayuda?</p>
          <p className="text-gray-500 dark:text-gray-400">Escribenos a soporte@urbanet.app</p>
        </div>
      </nav>
    </aside>
  );
}
