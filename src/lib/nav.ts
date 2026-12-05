export type NavItem = { href: string; label: string };
export type NavSection = { title: string; items: NavItem[] };

export const NAV: NavSection[] = [
  {
    title: "Territorio",
    items: [{ href: "/territorio", label: "Estados, municipios y parroquias" }],
  },
  {
    title: "Movilidad",
    items: [{ href: "/movilidad", label: "Vías y paradas" }],
  },
  {
    title: "Patrimonio",
    items: [
      { href: "/patrimonio/hitos", label: "Hitos turísticos" },
      { href: "/patrimonio/categorias", label: "Categorías" },
      { href: "/patrimonio/eventos", label: "Eventos" },
      { href: "/patrimonio/puntos-anclaje", label: "Puntos de anclaje" },
    ],
  },
  {
    title: "Actores",
    items: [
      { href: "/actores/visitantes", label: "Visitantes" },
      { href: "/actores/guias", label: "Guías" },
      { href: "/actores/comercios", label: "Comercios" },
      { href: "/actores/instituciones", label: "Instituciones" },
      { href: "/actores/validadores", label: "Validadores" },
      { href: "/actores/usuarios", label: "Usuarios" },
    ],
  },
  {
    title: "Rutas",
    items: [{ href: "/rutas", label: "Rutas turísticas" }],
  },
  {
    title: "Monitoreo",
    items: [
      { href: "/monitoreo/incidencias", label: "Incidencias" },
      { href: "/monitoreo/recorridos", label: "Verificar recorrido (VA-04)" },
    ],
  },
  {
    title: "Comercial",
    items: [
      { href: "/comercial/experiencias", label: "Experiencias" },
      { href: "/comercial/credenciales", label: "Credenciales" },
      { href: "/comercial/verificar", label: "Verificar credencial (VA-03)" },
    ],
  },
  {
    title: "Comunidad",
    items: [
      { href: "/comunidad/evaluaciones", label: "Evaluaciones" },
      { href: "/comunidad/historial", label: "Historial del visitante" },
    ],
  },
  {
    title: "Búsqueda",
    items: [
      { href: "/buscar", label: "Búsqueda avanzada (VA-01)" },
      { href: "/consultas", label: "Consultas del enunciado" },
    ],
  },
  {
    title: "Reportes",
    items: [
      { href: "/reportes/r-01", label: "R-01 Afluencia por ruta" },
      { href: "/reportes/r-02", label: "R-02 Incidencias por zona" },
      { href: "/reportes/r-03", label: "R-03 Conservación de hitos" },
      { href: "/reportes/r-04", label: "R-04 Guías certificados" },
      { href: "/reportes/r-05", label: "R-05 Experiencias vigentes" },
      { href: "/reportes/r-06", label: "R-06 Evaluaciones y seguridad" },
      { href: "/reportes/r-07", label: "R-07 Estado de paradas" },
      { href: "/reportes/r-08", label: "R-08 Comercios aliados" },
      { href: "/reportes/observatorio", label: "VA-06 Observatorio" },
    ],
  },
];

export function findNavLocation(pathname: string) {
  for (const section of NAV) {
    for (const item of section.items) {
      if (pathname === item.href) {
        return { section: section.title, label: item.label };
      }
    }
  }
  return { section: "Inicio", label: "Panel" };
}
