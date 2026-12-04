import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { leerSesion } from "@/lib/sesion";

export const metadata: Metadata = {
  title: "RutasVenezuela",
  description:
    "Plataforma de rutas turísticas y culturales de Venezuela. Proyecto de Sistemas de Bases de Datos, UCAB.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await leerSesion();

  return (
    <html lang="es">
      <body className="min-h-dvh bg-canvas text-ink">
        <AppShell sesion={sesion}>{children}</AppShell>
      </body>
    </html>
  );
}
