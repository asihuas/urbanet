"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type SidebarContextValue = {
  isOpen: boolean;
  isDesktop: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateState = () => setIsDesktop(mediaQuery.matches);

    updateState();
    mediaQuery.addEventListener("change", updateState);

    return () => {
      mediaQuery.removeEventListener("change", updateState);
    };
  }, []);

  useEffect(() => {
    setIsOpen(isDesktop);
  }, [isDesktop]);

  const toggleSidebar = useCallback(() => {
    setIsOpen((prev) => (isDesktop ? true : !prev));
  }, [isDesktop]);

  const closeSidebar = useCallback(() => {
    setIsOpen(isDesktop);
  }, [isDesktop]);

  const value = useMemo(
    () => ({
      isOpen,
      isDesktop,
      toggleSidebar,
      closeSidebar,
    }),
    [isOpen, isDesktop, toggleSidebar, closeSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);

  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }

  return context;
}
