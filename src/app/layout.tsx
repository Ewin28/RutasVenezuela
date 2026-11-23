import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "RutasVenezuela",
  description:
    "Plataforma de rutas turísticas y culturales de Venezuela. Proyecto de Sistemas de Bases de Datos, UCAB.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-canvas text-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
