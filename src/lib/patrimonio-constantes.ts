/**
 * Recursos del módulo Patrimonio que exponen CRUD propio: evento y punto de
 * anclaje. Viven fuera de `src/server/patrimonio.ts` para que las pantallas
 * puedan importarlos sin arrastrar el acceso a datos (ni `pg` al navegador).
 */

export const RECURSOS_PATRIMONIO = ["eventos", "puntos"] as const;

export type RecursoPatrimonio = (typeof RECURSOS_PATRIMONIO)[number];
