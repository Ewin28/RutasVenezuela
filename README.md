# RutasVenezuela

Plataforma web para la gestión de rutas turísticas y culturales de Venezuela. Proyecto de la
cátedra **Sistemas de Bases de Datos (INFO-02012)**, UCAB.

La aplicación corre en local (localhost), sin despliegue: un front en Next.js, una API en el
mismo proceso y PostgreSQL como base de datos con SQL escrito a mano.

## Documentación del proyecto

| Documento | Contenido |
| --- | --- |
| [`docs/`](docs/README.md) | PDFs de la Primera Entrega: requisitos, mockups, restricciones del ERE y modelo relacional. |
| [`db/README.md`](db/README.md) | Tablas, restricciones implementadas, scripts SQL y contrato de la API. |

## Stack

| Capa | Tecnología | Versión | Para qué |
| --- | --- | --- | --- |
| Front | [Next.js](https://nextjs.org/) (App Router) | 16.4.6 | Páginas, ruteo y API en un solo proceso. |
| UI | React | 19.3.1 | Componentes de las pantallas. |
| Tipado | TypeScript | 5.9 | Tipos estrictos de dominio, API y base. |
| Estilos | Tailwind CSS | 4.3.5 | Sistema de diseño (`@theme` en `globals.css`). |
| Gráficos | Recharts | 3.11.0 | Barras del reporte R-01. |
| Base | PostgreSQL | 17.10 | Motor relacional del proyecto. Compatible con 13 o superior. |
| Acceso a datos | [`pg`](https://node-postgres.com/) | 8.23.1 | Pool de conexiones y consultas parametrizadas. Sin ORM. |
| Pruebas de SQL | [PGlite](https://pglite.dev/) | 0.6.0 | PostgreSQL compilado a WASM para verificar sin instalar el motor. |
| Pruebas de API | PGlite Socket | 0.3.0 | Expone PGlite por TCP y permite que `pg` se conecte como a un Postgres real. |

Decisiones de fondo:

- **Reglas en PostgreSQL.** El esquema usa `CHECK`, `UNIQUE`, claves foráneas compuestas,
  triggers, funciones y procedimientos almacenados en SQL y PL/pgSQL. Los roles del
  gestor controlan el acceso a los objetos.
- **Una sola app.** El front y la API comparten proceso, que es lo que pide un trabajo local.
- **Capa de datos aislada.** Los componentes no hablan SQL: llaman a `src/lib/*` y a la API.

## Requisitos

- **Node.js 20.9 o superior** (probado con 24.16.0) y **npm** (probado con 11.13.0).
- Para la opción con PostgreSQL instalado: **PostgreSQL 13 o superior** (probado con
  PostgreSQL 17.10 instalado) con `psql` disponible.
- Opcional: un cliente gráfico como pgAdmin o DBeaver para inspeccionar la base.

Ambiente único de desarrollo: **Windows 11 Home de 64 bits**, Node.js 24.16.0, npm 11.13.0 y
PostgreSQL 17.10 en `localhost:5432`. La aplicación corre solo en local; no hay Docker ni
otro motor de base de datos.

No hace falta Docker, PHP, .NET ni Python.

## Cómo correr la app

```bash
npm install
```

Elegí una de las dos opciones.

### Opción A — PostgreSQL embebido (sin instalar nada)

```bash
npm run dev:local
```

Qué hace el script:

1. Crea la base en `./.pglite` (ignorada por git).
2. Si es la primera vez, aplica `db/01_drop.sql`, `db/02_schema.sql`, `db/03_seed.sql` y `db/04_seguridad.sql`.
3. Expone el motor en `postgresql://postgres:postgres@127.0.0.1:55432/postgres`.
4. Arranca Next con `DATABASE_URL` apuntando a ese motor.

Abrí <http://localhost:3000>. Los cambios que hagas en el módulo Hito se guardan en `./.pglite`
y sobreviven al refresh y al reinicio.

> Es el atajo de desarrollo, no el entregable: la entrega final usa PostgreSQL instalado.
> Para empezar de cero, borrá la carpeta `.pglite` y volvé a correr el script.

### Opción B — PostgreSQL instalado

1. Creá la base:

```bash
createdb -U postgres rutasvenezuela
```

2. Aplicá los scripts en orden:

```bash
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/01_drop.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/02_schema.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/03_seed.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/04_seguridad.sql
```

3. Configurá la conexión:

```bash
cp .env.example .env.local
```

Editá `.env.local` con tus credenciales. La aplicación se conecta con `rv_app`, la cuenta de
menor privilegio que crea `04_seguridad.sql`:

```env
DATABASE_URL=postgresql://rv_app:rv_app_demo@localhost:5432/rutasvenezuela
```

Ajustá el puerto al de tu instalación (5432 es el valor por defecto). Si la cuenta ya existía, usá su contraseña actual. Cambiá la contraseña
de demostración en un despliegue real. Las tres cuentas están detalladas en
[`db/README.md`](db/README.md#seguridad-roles-cuentas-y-privilegios-t09).

Generá una clave privada y guardala en `.env.local` como `CREDENCIAL_FIRMA_CLAVE`:

```bash
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
```

Conservá esa clave entre reinicios para poder verificar los pases emitidos.
`npm run dev:local` prepara su propia clave en `.pglite/rv-firma.key`.

4. Arrancá el front:

```bash
npm run dev
```

Notas para Windows: si `createdb` y `psql` no se reconocen, agregá
`C:\Program Files\PostgreSQL\<versión>\bin` al `PATH` o usá la ruta completa. También podés
ejecutar los tres scripts desde el Query Tool de pgAdmin.

### Si no hay base configurada

La app **no se rompe**: el front cae a datos de ejemplo, muestra un aviso y deshabilita las
escrituras. La API responde `503` con `db_not_configured`, `db_unreachable` o
`schema_missing` según el caso. Es preferible un error visible a fingir que guardó.

### Producción local

```bash
npm run build
npm start
```

## Scripts

| Script | Qué hace | Requisitos |
| --- | --- | --- |
| `npm run dev` | Next en modo desarrollo contra `DATABASE_URL`. | `.env.local` con base y esquema aplicados. |
| `npm run dev:local` | PostgreSQL embebido + Next, todo en uno. | Nada más que `npm install`. |
| `npm run build` | Build de producción y prerender de las pantallas. | — |
| `npm start` | Sirve el build de producción. | `npm run build` antes. |
| `npm run typecheck` | TypeScript estricto sin emitir archivos. | — |
| `npm run db:check` | Aplica los cuatro SQL en PGlite y prueba cada restricción (151 casos). | — |
| `npm run api:check` | Levanta PGlite + `next start` y ejerce la API (207 casos). | `npm run build` antes. |

## Pantallas

| Ruta | Mockup | Estado |
| --- | --- | --- |
| `/ingresar` | Inicio de sesión | Dos accesos: empleado (backoffice) y visitante (catálogo). |
| `/consultas` | Consultas del enunciado | C-01 y P-10 (anclajes AR cercanos), C-03 (tiempos de llegada), C-04 (incidencias críticas por parada), C-07 (secuencia origen → destino) y P-09 (coordenadas repetidas). |
| `/` | Panel inicial | Índice de módulos conectados a la API. |
| `/territorio` | CRUD patrón A | **Persiste en PostgreSQL**: estados, municipios y parroquias con alta, edición, bajas protegidas y cascada de claves. El alta de un estado crea su primer municipio y su primera parroquia; la de un municipio crea su primera parroquia (T01 y T02). |
| `/movilidad` | CRUD patrón A | **Persiste en PostgreSQL**: vías con modos permitidos y paradas con accesibilidad, horario y hitos cercanos. |
| `/patrimonio/eventos` | CRUD patrón A | **Persiste en PostgreSQL**: eventos con fechas validadas (M07) y hito abierto (M08). |
| `/patrimonio/puntos-anclaje` | CRUD patrón A | **Persiste en PostgreSQL**: puntos de anclaje con escala, radio y orientación del recurso 3D (R09). |
| `/actores/visitantes` | CRUD patrón A | **Persiste en PostgreSQL**: visitantes con contacto de emergencia y accesibilidad. |
| `/actores/guias` | CRUD patrón A | **Persiste en PostgreSQL**: guías con licencia, tarifa, especialidades e idiomas. |
| `/actores/comercios` | CRUD patrón A | **Persiste en PostgreSQL**: comercios con RIF, aforo y horario. |
| `/actores/instituciones` | CRUD patrón A | **Persiste en PostgreSQL**: instituciones con nivel territorial y decreto. |
| `/actores/validadores` | CRUD patrón A | **Persiste en PostgreSQL**: validador de comercio o de guía, nunca de ambos (T11). |
| `/actores/usuarios` | CRUD patrón A | **Persiste en PostgreSQL**: cuentas asociadas a un actor, con contraseña cifrada y nunca devuelta. |
| `/patrimonio/hitos` | 3.1 Hito turístico | **Persiste en PostgreSQL** (listar, crear, editar, borrar). |
| `/rutas` | 3.2 Ruta turística | Persiste en PostgreSQL e incluye itinerarios ordenados, categorías, vías y guías. |
| `/monitoreo/incidencias` | 3.3 Incidencia | Guarda reportes, confirmaciones, prórrogas y cierres. |
| `/comercial/experiencias` | Experiencias promocionales | Persiste en PostgreSQL y enlaza rutas, guías, comercios e hitos. |
| `/comercial/credenciales` | 3.4 Credencial digital | Emite códigos firmados y guarda edición, cancelación y canje en PostgreSQL. |
| `/comercial/verificar` | VA-03 Verificación de credencial | Comprueba formato, firma y estado. Registra cada intento en la bitácora. |
| `/comunidad/evaluaciones` | 3.5 Evaluación | Consulta y modera las evaluaciones; registra visitas y recorridos verificables. |
| `/explorar/evaluaciones` | 3.5 Evaluación del visitante | El visitante publica su opinión sobre los lugares que recorrió y edita su evaluación dentro de los 7 días desde la emisión. |
| `/reportes/r-01` | 3.6 Afluencia por ruta | **Persiste en PostgreSQL**: función `reporte_afluencia_ruta`, gráfico de barras y export CSV. |
| `/reportes/r-02` | 3.7 Incidencias por zona | **Persiste en PostgreSQL**: función `reporte_incidencias_zona`, mapa de calor y export CSV. |
| `/reportes/r-03` | Reporte de conservación | **Persiste en PostgreSQL**: función `reporte_conservacion_hitos` y export CSV. |
| `/reportes/r-04` | Reporte de guías certificados | **Persiste en PostgreSQL**: función `reporte_guias_certificados` y export CSV. |
| `/reportes/r-05` | Experiencias promocionales vigentes | SQL, período y comercio, línea de tiempo y CSV. |
| `/reportes/r-06` | Evaluaciones y seguridad percibida | SQL, período y tipo de lugar, promedios y comentarios. |
| `/reportes/r-07` | Estado de paradas | SQL, estado y modalidad, ubicación y vía. |
| `/reportes/r-08` | Comercios aliados | SQL, fecha y categoría, aforo, horario y promociones activas. |
| `/reportes/observatorio` | VA-06 Observatorio | **Persiste en PostgreSQL**: series temporales, afluencia por zona, conservación y demanda, con export CSV. |
| `/buscar` | VA-01 Búsqueda avanzada | **Persiste en PostgreSQL**: filtros combinados, disponibilidad horaria y radio Haversine. |
| `/explorar` | Portal de visitante | **Requiere sesión**: catálogo público de solo lectura que busca y filtra rutas e hitos por categoría, zona y dificultad. |
| `/explorar/rutas/:clave` | Ficha pública de ruta | Itinerario, categorías, guías y vías. |
| `/explorar/hitos/:clave` | Ficha pública de hito | Estado operativo, horarios, coordenadas, calificación y rutas que pasan por el lugar. |
| `/explorar/crear-ruta` | Crear mi ruta | **Requiere sesión de visitante**: el visitante arma su ruta dinámica eligiendo hitos y paradas, ordenándolos y marcando preferencias de transporte. |

Los módulos de datos comparten el patrón pedido por los mockups: formulario a la izquierda,
listado a la derecha, buscador, filtros, orden por clic en el encabezado, paginado y nota al
pie. La barra lateral de navegación no está en los mockups; se agregó porque con solo el
breadcrumb no hay forma de moverse entre las pantallas.

La aplicación tiene dos modos sobre la misma base de datos y la misma API: **gestión** (el
backoffice con formularios, tablas y reportes) y **visitante** (el catálogo público de solo
lectura en `/explorar`). El encabezado de cada modo permite cambiar al otro. El portal de
visitante no muestra formularios ni códigos internos y reutiliza las consultas existentes.

## Acceso y sesiones

La app pide iniciar sesión en `/ingresar`. Hay dos tipos de sesión sobre la misma base:

| Modo | Quién entra | A dónde va | Cuentas de ejemplo |
| --- | --- | --- | --- |
| Empleado | Cuentas `COMERCIO`, `GUIA` o `INSTITUCION` de `usuario` | Backoffice completo: CRUD y reportes | `USR-003`, `USR-005`, `USR-007` |
| Visitante | Cuentas `VISITANTE` | Catálogo público `/explorar` | `USR-001`, `USR-002` |

Todas las cuentas de la semilla usan la contraseña **`demo1234`**. El login verifica el hash
`scrypt` de `usuario.contrasena`; la API nunca devuelve ese campo. Para poder autenticar,
`db/04_seguridad.sql` concede `SELECT (contrasena)` **solo a la cuenta `rv_app`**: los reportes,
`rv_lectura` y `rv_analista` siguen sin acceso a la columna.

La sesión se guarda en una cookie `HttpOnly`, `SameSite=Lax`, firmada con HMAC-SHA256 y con
vencimiento de 8 horas. La firma usa `SESSION_SECRET`; si no está definida, la app usa un
secreto de desarrollo (ver `.env.example`). El proxy de Next (`src/proxy.ts`) manda al login
cuando no hay sesión, impide que una sesión de visitante abra el backoffice y deja que un
empleado previsualice `/explorar`.

La API HTTP queda abierta para las pruebas automatizadas (`npm run api:check`); la seguridad
de la base sigue en `db/04_seguridad.sql` con los roles `rv_app`, `rv_analista` y `rv_admin`.

## API

Todas las rutas devuelven JSON. Base: `http://localhost:3000`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/salud` | Estado de la conexión, versión del motor y conteo de tablas. |
| GET | `/api/catalogos` | Estados, municipios, parroquias y categorías para los selects. |
| GET | `/api/territorio` | Estados, municipios y parroquias con sus conteos de hijos. |
| POST | `/api/territorio/:nivel` | Alta en `estados`, `municipios` o `parroquias`. |
| PUT | `/api/territorio/:nivel/:clave` | Edición; renombrar o mover arrastra los hijos por `ON UPDATE CASCADE`. |
| DELETE | `/api/territorio/:nivel/:clave` | Baja; responde 400 si hay registros dependientes. |
| GET | `/api/movilidad` | Vías con sus modos, paradas con su vía e hitos cercanos, y el catálogo de hitos. Filtra en el servidor con `?estado=`, `?tipo=`, `?modalidad=`, `?via=` y `?estadoParada=`. |
| GET | `/api/movilidad/:recurso/:codigo` | Vía o parada puntual. |
| POST | `/api/movilidad/vias` | Alta de vía con sus modos permitidos. |
| POST | `/api/movilidad/paradas` | Alta de parada con servicios, horario e hitos cercanos. |
| PUT | `/api/movilidad/:recurso/:codigo` | Edición; la clave puede cambiar y los hijos se arrastran. |
| DELETE | `/api/movilidad/:recurso/:codigo` | Baja; responde 400 si hay incidencias, rutas u otros dependientes. |
| GET | `/api/actores` | Visitantes, guías, comercios, instituciones, validadores, usuarios y catálogos de referencia. |
| GET | `/api/actores/:recurso/:clave` | Actor puntual; la contraseña de usuario nunca se devuelve. |
| POST | `/api/actores/:recurso` | Alta en `visitantes`, `guias`, `comercios`, `instituciones`, `validadores` o `usuarios`. |
| PUT | `/api/actores/:recurso/:clave` | Edición; la clave puede cambiar y las listas hijas se reemplazan en la transacción. |
| DELETE | `/api/actores/:recurso/:clave` | Baja; responde 400 si el actor tiene dependientes. |
| GET | `/api/patrimonio` | Eventos, puntos de anclaje y catálogo de hitos. |
| GET | `/api/patrimonio/:recurso/:clave` | Evento o punto puntual por clave de cinco partes. |
| POST | `/api/patrimonio/eventos` | Alta de evento con fechas validadas (M07) y hito abierto (M08). |
| POST | `/api/patrimonio/puntos` | Alta de punto de anclaje con los parámetros del recurso 3D (R09). |
| PUT | `/api/patrimonio/:recurso/:clave` | Edición; la clave compuesta puede cambiar. |
| DELETE | `/api/patrimonio/:recurso/:clave` | Baja; responde 400 si hay dependientes. |
| GET | `/api/hitos` | Listado de hitos. Acepta `?q=`, `?parroquia=`, `?estado=`, `?categoria=`. |
| GET | `/api/categorias` | Categorías con la cantidad de hitos y rutas asociadas. |
| POST | `/api/categorias` | Alta de categoría. |
| GET | `/api/categorias/:nombre` | Categoría puntual. |
| PUT | `/api/categorias/:nombre` | Edición; el nombre puede cambiar y arrastra hitos y rutas. |
| DELETE | `/api/categorias/:nombre` | Baja; responde 400 si tiene hitos o rutas asociadas. |
| GET | `/api/rutas` | Listado de rutas. Filtra en el servidor con `?tipo=`, `?municipio=` y `?categoria=`. |
| POST | `/api/rutas` | Alta de ruta con itinerario, categorías, guías, vías y preferencias. |
| GET | `/api/rutas/mias` | Rutas dinámicas del visitante de la sesión; 401 sin sesión y 403 si no es visitante. |
| POST | `/api/rutas/mias` | Crea una ruta dinámica: el tipo y el creador salen de la sesión, y el territorio, las categorías y las vías se derivan de los puntos elegidos. |
| GET | `/api/consultas/anclajes-cercanos` | C-01 y P-10: anclajes cuyo radio de activación alcanza la posición (`?latitud=`, `?longitud=`, `?elevacion=`, `?radio=`). |
| GET | `/api/consultas/tiempos-itinerario` | C-03: minutos estimados de llegada a cada punto de una ruta (`?nombre=`, `?municipio=`, `?estado=`). |
| GET | `/api/consultas/incidencias-parada` | C-04: incidencias críticas activas en la vía de una parada (`?codigo=`). |
| GET | `/api/consultas/secuencia` | C-07: tramo ordenado entre dos hitos (`?origen=`, `?destino=`). |
| GET | `/api/consultas/coordenadas-repetidas` | P-09: coordenadas con más de un hito. |
| POST | `/api/hitos` | Alta con categorías y horarios en una transacción. |
| GET | `/api/hitos/:clave` | Ficha por clave compuesta. |
| PUT | `/api/hitos/:clave` | Actualización completa; puede cambiar la clave y arrastra los hijos. |
| DELETE | `/api/hitos/:clave` | Baja con borrado en cascada de categorías y horarios. |
| GET | `/api/reportes` | Catálogos de filtros de los reportes: estados, municipios, parroquias, categorías, zonas, idiomas y especialidades. |
| GET | `/api/reportes/r-01` | Afluencia por ruta. Acepta `?desde=` y `?hasta=` (AAAA-MM-DD). |
| GET | `/api/reportes/r-02` | Incidencias por zona. Acepta `?estado=` y `?municipio=`. |
| GET | `/api/reportes/r-03` | Conservación de hitos. Acepta `?estado=` y `?parroquia=`. |
| GET | `/api/reportes/r-04` | Guías certificados. Acepta `?zona=`, `?idioma=` y `?especialidad=`. |
| GET | `/api/observatorio` | VA-06: agregados por período y zona. Acepta `?desde=`, `?hasta=` y `?estado=`. |
| GET | `/api/buscar` | VA-01: hitos y rutas. Acepta `?q=`, `?categoria=`, `?estado=`, `?dia=`, `?hora=`, `?lat=`, `?lon=` y `?radio=`. |

La clave de un hito son sus cuatro columnas unidas por `~`, codificadas para URL:

```
Plaza%20Bol%C3%ADvar~Catedral~Libertador~Distrito%20Capital
```

La API la devuelve en el campo `id` y el front la usa tal cual.

Ejemplo de alta:

```bash
curl -X POST http://localhost:3000/api/hitos \
  -H "Content-Type: application/json" \
  -d '{
    "nombreHito": "Museo de la Estampa",
    "nombreParroquia": "Altagracia",
    "nombreMunicipio": "Libertador",
    "nombreEstado": "Distrito Capital",
    "estadoOperativo": "disponible",
    "libreAcceso": true,
    "latitud": 10.5121,
    "longitud": -66.9042,
    "elevacion": 891,
    "categorias": ["Museo"],
    "horarios": []
  }'
```

Errores:

```json
{ "error": { "code": "constraint_violation", "message": "…", "constraint": "ck_hito_latitud" } }
```

| HTTP | Cuándo |
| --- | --- |
| 400 | Validación de la API o `CHECK`/`NOT NULL` de PostgreSQL. |
| 404 | La clave no existe. |
| 409 | Clave duplicada o clave foránea inexistente. |
| 503 | Sin `DATABASE_URL`, base inaccesible o esquema sin aplicar. |

El nombre del constraint viaja en la respuesta, así que un rechazo se puede rastrear hasta la
regla del ERE que lo origina.

## Estructura

```
.
├─ db/                    SQL escrito a mano (drop, schema, seed) y su README
├─ docs/                  PDFs de la entrega + índice
├─ odd/tasks/             Registro de trabajo: specs, tareas y evidencia
├─ scripts/
│  ├─ db-check.mjs        Verificación de las restricciones en PGlite
│  ├─ api-check.mjs       Prueba de integración de la API
│  └─ dev-local.mjs       PostgreSQL embebido + Next
├─ src/
│  ├─ app/                Páginas y rutas de API (App Router)
│  ├─ components/
│  │  ├─ layout/          AppShell y VisitanteShell: cabecera, breadcrumb, barra lateral
│  │  ├─ sesion/          Formulario de inicio de sesión
│  │  ├─ visitante/       Catálogo público del portal de visitante
│  │  └─ ui/              Card, Button, Field, Chip, Stars, DataTable, Detail
│  ├─ lib/
│  │  ├─ data/            Datos de ejemplo para las pantallas sin backend
│  │  ├─ apiClient.ts     Cliente HTTP del front
│  │  ├─ db.ts            Pool de pg y helper de transacción
│  │  ├─ http.ts          Respuestas y traducción de errores de PostgreSQL
│  │  ├─ password.ts      Hash scrypt y verificación de contraseñas
│  │  ├─ sesion*.ts       Token firmado, cookie y tipos de la sesión
│  │  ├─ types.ts         Tipos de dominio
│  │  └─ use*.ts          Hooks de datos y formulario
│  ├─ proxy.ts            Guarda de navegación por rol
│  └─ server/             Repositorios, validación y reglas de la API
└─ .env.example           Plantilla de configuración
```

## Base de datos

Para preparar o reiniciar la base de prueba, los scripts se aplican en este orden: `01_drop.sql` → `02_schema.sql` →
`03_seed.sql` → `04_seguridad.sql`. El detalle de cada tabla y restricción está en [`db/README.md`](db/README.md).

El reinicio borra los objetos y datos del proyecto solo de la base indicada. Conserva las cuentas y los roles del gestor. El esquema actual incluye 38 tablas de territorio, patrimonio, movilidad, actores, rutas, comercial, monitoreo y comunidad.
El detalle está en [`db/README.md`](db/README.md).

Restricciones implementadas: R01–R05, R07–R09, R16–R20, T09–T11, T19 y M01–M05,
M07–M09, M16–M20, M46 en territorio, patrimonio, movilidad y actores; R10–R15,
R21–R45, T04–T08, T12–T18 y M10–M15, M21–M45 en rutas, comercial, monitoreo y
comunidad. R06 mantiene el atributo `hito.calificacion_promedio` con un trigger sobre
`evaluacion`, y `reemplazar_horarios_hito(...)` reemplaza los horarios de un hito en una
sola operación. Las que cruzan dos tablas —como M03 (libre acceso si y solo si no tiene horarios)— se
resuelven con triggers, y M03 se valida en el `COMMIT`, por eso el alta y la edición van en
una transacción.

Las funciones `reporte_afluencia_ruta`, `reporte_incidencias_zona`,
`reporte_conservacion_hitos` y `reporte_guias_certificados` resuelven los reportes R-01 a R-04
con datos de las tablas, sin cálculos en la aplicación. El observatorio (VA-06) agrega
recorridos, visitas, evaluaciones e incidencias por día y por zona directamente en PostgreSQL,
y la búsqueda avanzada (VA-01) combina filtros y distancia Haversine en la misma consulta.

Los reportes son **nativos de la aplicación web**, una de las dos opciones que admite la
consigna junto con las plantillas de motores de informes como JasperReports o jsreport: la
fuente de cada uno es su función SQL en `db/02_schema.sql` y su pantalla en `src/app/reportes/`.
No se usan plantillas externas.

`04_seguridad.sql` implementa la seguridad del gestor: roles de grupo por módulo, cuentas
`rv_app`, `rv_analista` y `rv_admin`, `CONNECT` y `USAGE` como privilegios del sistema y
`SELECT`/`INSERT`/`UPDATE`/`DELETE`, `TRUNCATE` y `EXECUTE` como privilegios sobre objetos.
`rv_analista` solo lee y ejecuta los reportes; `rv_app` escribe los ocho módulos pero no puede
crear objetos. El detalle y la matriz de permisos están en
[`db/README.md`](db/README.md#seguridad-roles-cuentas-y-privilegios-t09).

## Verificación

```bash
npm run typecheck     # TypeScript estricto
npm run db:check      # 151/151 comprobaciones del esquema y la seguridad
npm run build         # build de producción
npm run api:check     # 207/207 casos de la API (requiere el build anterior)
```

`db:check` y `api:check` usan PGlite, el mismo motor PostgreSQL compilado a WebAssembly.
El esquema completo se probó además en **PostgreSQL 17.10 instalado** (clúster temporal en
el puerto 55433): el 25/11 la versión de 22 tablas, el 29/11 la de 35 tablas y el 01/12 la
versión completa con seguridad, con los cuatro scripts aplicados dos veces seguidas sin errores.

El 03/12 se cargaron los cuatro scripts en PostgreSQL 17.12 para Windows en una base
de ensayo. Las 37 tablas tenían datos, la web y la API leyeron el servidor local y
se comprobó el canje con `rv_app` y el bloqueo de lectura de hashes con `rv_analista`.
Para practicar con pgAdmin, consultar el [guion de defensa](docs/defensa.md).

La suite de API también pasó sobre PostgreSQL 17.12 con la cuenta `rv_app`. Para
repetirla, creá una base vacía llamada `rutasvenezuela_api_check` en el PostgreSQL
local de práctica (`127.0.0.1`), asigná a `RUTAS_API_CHECK_LOCAL_URL` su URL de
conexión administrativa y ejecutá `npm run api:check`. La prueba prepara el esquema
y los permisos de demostración mediante los cuatro scripts y deja los datos para inspección.

## Estado de la entrega

Hecho:

- Documentación de la Primera Entrega en `docs/`.
- Pantallas de los módulos 3.1–3.5 y reportes 3.6–3.8.
- Esquema PostgreSQL de territorio, patrimonio, movilidad, actores, rutas, comercial, monitoreo y comunidad, con sus restricciones.
- Hitos, Rutas, Experiencias, Credenciales, Incidencias, Evaluaciones, Territorio, Movilidad, Actores y Patrimonio conectados a PostgreSQL.
- Verificación automática del esquema y la seguridad (151 casos) y de la API (207 casos).
- Prueba del esquema completo (37 tablas) contra PostgreSQL 17.10 instalado el 29/11 y reinstalación desde cero en PostgreSQL 17.12 el 03/12.
- Funciones de los reportes R-01 a R-04 en el esquema (`reporte_*`), con 13 comprobaciones nuevas.
- Seguridad de la base: roles por módulo, cuentas `rv_app`/`rv_analista`/`rv_admin` y privilegios del sistema y de objetos (T09).
- Pantallas de territorio, movilidad, actores y patrimonio conectadas a la API.
- Reportes R-01 a R-04 conectados a las funciones de PostgreSQL, con filtros, gráficos, paginado, búsqueda, orden y export CSV.
- Búsqueda avanzada VA-01 y observatorio de estadísticas VA-06 con sus endpoints y pantallas.
- Portal de visitante con catálogo, fichas públicas de ruta y de hito, y cambio de modo desde el encabezado.
- Inicio de sesión con dos roles: empleado (backoffice) y visitante (catálogo), con cookie firmada y guardas por rol.

- VA-03: emisión de códigos firmados, verificador y bitácora de intentos.
- Reportes R-05 a R-08 con funciones de PostgreSQL, filtros y CSV.
- VA-04, verificación guiada del recorrido (`/monitoreo/recorridos`) e historial del visitante
  (`/comunidad/historial`).

## Problemas comunes

| Síntoma | Causa y solución |
| --- | --- |
| El listado de Hito dice "Vista previa sin base de datos" | No hay `DATABASE_URL` o la base no responde. Revisá `.env.local` o usá `npm run dev:local`. |
| `schema_missing` | Falta aplicar `db/02_schema.sql` en la base configurada. |
| `database_missing` | La base `rutasvenezuela` no existe: creala con `createdb`. |
| `db_unreachable` | PostgreSQL no está corriendo o el puerto/credenciales no coinciden. |
| El puerto 3000 está ocupado | Next usa el siguiente libre; mirá la URL que imprime en consola. |
| `api:check` falla al arrancar | Falta `npm run build`; el script lo avisa. |
| Los acentos se ven mal al probar con curl en PowerShell | Mandá el cuerpo como bytes UTF-8 (`--data-binary @archivo.json`) o usá `curl.exe`. |
