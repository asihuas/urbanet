import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ReservationsProvider } from "@/components/reservas/ReservationsProvider";
import { AnnouncementsProvider } from "@/components/anuncios/AnnouncementsProvider";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://urbanet.local"),
  title: {
    default: "UrbaNet | Gestión de comunidades residenciales",
    template: "%s | UrbaNet",
  },
  description:
    "Plataforma SaaS para administrar edificios y condominios con reservas, anuncios y pagos centralizados.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.variable} min-h-screen bg-gray-50 text-gray-900`}>
        <ThemeProvider>
          <AuthProvider>
            <ReservationsProvider>
              <AnnouncementsProvider>
                <SidebarProvider>
                  <MainLayout>{children}</MainLayout>
                </SidebarProvider>
              </AnnouncementsProvider>
            </ReservationsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
