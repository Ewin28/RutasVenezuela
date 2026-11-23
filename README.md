# RutasVenezuela

Plataforma de rutas turísticas y culturales de Venezuela. Proyecto de la cátedra Sistemas
de Bases de Datos (INFO-02012), UCAB.

## Documentación

Los documentos de la Primera Entrega (requisitos, mockups, restricciones del ERE y modelo
relacional) están en [`docs/`](docs/README.md). El detalle del esquema y de la API está en
[`db/README.md`](db/README.md).

## Stack

Next.js 16 (App Router) + TypeScript + Tailwind 4 + Recharts en el front, PostgreSQL con SQL
escrito a mano y `node-postgres` en el back. Sin ORM: las 46 restricciones del ERE viven en la
base con `CHECK`, `UNIQUE`, claves foráneas, triggers y procedimientos.

## Puesta en marcha

### Opción A — PostgreSQL embebido (sin instalar nada)

```bash
npm install
npm run dev:local
```

Crea la base en `./.pglite`, aplica `db/01_drop.sql`, `db/02_schema.sql` y `db/03_seed.sql`,
expone PostgreSQL en el puerto 55432 y arranca Next en <http://localhost:3000>. Es el atajo
para desarrollar; la entrega final usa PostgreSQL instalado (Opción B).

### Opción B — PostgreSQL instalado

```bash
createdb -U postgres rutasvenezuela
psql -U postgres -d rutasvenezuela -f db/01_drop.sql
psql -U postgres -d rutasvenezuela -f db/02_schema.sql
psql -U postgres -d rutasvenezuela -f db/03_seed.sql
cp .env.example .env.local     # ajustá DATABASE_URL
npm install
npm run dev
```

Si no hay `DATABASE_URL`, el front sigue funcionando con los datos de ejemplo y muestra un
aviso: las escrituras quedan deshabilitadas en lugar de fingir que se guardaron.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Next en desarrollo contra el PostgreSQL de `DATABASE_URL`. |
| `npm run dev:local` | PostgreSQL embebido (PGlite) + Next, sin instalar PostgreSQL. |
| `npm run build` | Build de producción (prerenderiza las pantallas). |
| `npm run typecheck` | TypeScript sin emitir. |
| `npm run db:check` | Aplica los scripts SQL en PGlite y verifica las restricciones (17 casos). |
| `npm run api:check` | Prueba de integración: Next + PGlite + las rutas de la API (36 casos). |

## Estado

- Front de los cinco módulos y los reportes R-01, R-02 y R-05 de la Primera Entrega.
- Esquema inicial de PostgreSQL: territorio (Estado, Municipio, Parroquia) y patrimonio
  (Categoría, Hito, Hito_Categoría, Hito_Horario, Evento), con M01–M05 y M07–M08.
- API REST de hitos (listar, leer, crear, actualizar, borrar) y catálogos. El módulo Hito
  del front ya persiste contra la base.
- Pendiente: el resto de las entidades del modelo (Vía, Parada, Ruta, Experiencia,
  Credencial, Incidencia, Evaluación, actores y roles) y su capa de API.
