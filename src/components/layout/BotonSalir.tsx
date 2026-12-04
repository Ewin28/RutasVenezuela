"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Cierra la sesión y vuelve al ingreso. La cookie la borra el route handler;
 * después se refresca el árbol para que el proxy vuelva a evaluar la navegación.
 */
export function BotonSalir({ className }: { className?: string }) {
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    try {
      await fetch("/api/sesion", { method: "DELETE" });
    } catch {
      // Si la petición falla, el proxy conserva la sesión y la app vuelve a entrar.
    }
    router.push("/ingresar");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={salir}
      disabled={saliendo}
      className={className}
    >
      {saliendo ? "Saliendo…" : "Salir"}
    </button>
  );
}
