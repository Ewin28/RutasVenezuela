const ZONA_HORARIA = "America/Caracas";

function partesDeFecha(fecha: Date): { anio: string; mes: string; dia: string } {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? "";

  return { anio: valor("year"), mes: valor("month"), dia: valor("day") };
}

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria del proyecto. */
export function fechaHoy(): string {
  const { anio, mes, dia } = partesDeFecha(new Date());
  return `${anio}-${mes}-${dia}`;
}

/** Fecha de hace N días (AAAA-MM-DD) en la zona horaria del proyecto. */
export function fechaHaceDias(dias: number): string {
  const { anio, mes, dia } = partesDeFecha(new Date());
  const fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  fecha.setUTCDate(fecha.getUTCDate() - dias);
  return fecha.toISOString().slice(0, 10);
}
