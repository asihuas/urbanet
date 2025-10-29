"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { useSidebar } from "./SidebarContext";

export function MainLayout({ children }: { children: ReactNode }) {
  const { isOpen, isDesktop, closeSidebar } = useSidebar();
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith("/auth");

  if (isAuthRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-50 via-white to-gray-100 px-4 py-10">
        <main className="w-full max-w-4xl">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <Navbar />
      <div className="relative flex">
        <Sidebar />
        <div className="flex-1 px-4 py-6 transition-all md:px-8">
          <main className="mx-auto max-w-6xl">{children}</main>
        </div>
      </div>
      {isOpen && !isDesktop && (
        <button
          type="button"
          aria-label="Cerrar menu lateral"
          onClick={closeSidebar}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm md:hidden"
        />
      )}
    </div>
  );
}
