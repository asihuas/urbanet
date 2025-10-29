"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useThemeMode } from "./ThemeProvider";

export function ModeToggle() {
  const { theme, toggleTheme } = useThemeMode();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Cambiar tema"
      onClick={toggleTheme}
      className="h-10 w-10 rounded-full border border-gray-200 bg-white/80 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
    >
      {theme === "light" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}
