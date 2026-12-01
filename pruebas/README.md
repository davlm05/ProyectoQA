# Suite de auditoría — Restaurante E2

Artefactos de prueba del Proyecto Integrado de Auditoría y Validación (IC-6831) sobre el
sistema Restaurante E2 (IC-4302). El sistema auditado vive en `proyecto/` y no se
modifica: estas pruebas lo cargan por ruta absoluta y sustituyen su infraestructura con
dobles, o lo ejercitan por su interfaz HTTP real.

## Organización

| Carpeta | Contenido |
| --- | --- |
| `helpers/` | Dobles compartidos (PostgreSQL, MongoDB, Redis, Express), cliente HTTP del SUT y lectura del estado persistido. |
| `unitarias/` | Nivel unitario, con dobles de prueba. No requiere el ambiente levantado. |
| `integracion/` | Nivel integración contra PostgreSQL, MongoDB y Redis reales. Afirma sobre el estado persistido, no solo sobre la respuesta. |
| `sistema/` | Nivel sistema de punta a punta con Playwright, por la interfaz real. |
| `seguridad/` | Las 6 verificaciones de seguridad (VS-01 a VS-06) y la matriz de controles de acceso. Usa el runner `node:test`. |
| `rendimiento/k6/` | Escenarios de carga EP-01, EP-01b y EP-02. |
| `estatico/` | Análisis estático: ESLint con `eslint-plugin-sonarjs` y jscpd. |
| `herramientas/` | Utilidades de apoyo: carga de datos sintéticos, batería de equivalencia entre motores, cálculo de deuda técnica y generación de los resúmenes de evidencia. |

La evidencia que producen estas pruebas se deposita en `evidencia/`, en la raíz del
repositorio. Ver `evidencia/README.md`.

## Requisitos

- Node.js 20 y npm.
- Docker Desktop, para los niveles de integración, sistema, seguridad y rendimiento
  (`proyecto/scripts/start.ps1` levanta el ambiente completo).
- k6, solo para los escenarios de rendimiento.
- Python 3, solo para los generadores de resúmenes de `herramientas/`.

## Puesta en marcha

```bash
cd pruebas
npm install
npx playwright install chromium
cp .env.example .env     # datos sintéticos; no contiene credenciales reales
```

## Ejecución

| Comando | Qué corre |
| --- | --- |
| `npm test` | Suite completa automatizada: unitarias, integración y sistema. |
| `npm run test:unitarias` | Solo el nivel unitario (no necesita Docker). |
| `npm run test:integracion` | Solo integración, contra los servicios reales. |
| `npm run test:sistema` | Solo el nivel sistema con Playwright. |
| `npm run test:seguridad` | Las 6 verificaciones de seguridad (`node:test`). |
| `npm run estatico` | ESLint sobre los dos microservicios del SUT. |
| `npm run duplicacion` | jscpd sobre los dos microservicios del SUT. |
| `npm run perf:ep01` / `perf:ep01b` / `perf:ep02` | Escenarios de carga con k6. |

### Pruebas con ambos motores de persistencia

El RNF-05 exige que el sistema funcione con PostgreSQL y con MongoDB. La suite se corre una
vez por motor. Entre corridas hay que **vaciar Redis**, porque la clave de caché no incluye
el motor y el sistema seguiría sirviendo datos del anterior (defecto D-FLX-03):

```bash
docker exec redis redis-cli FLUSHALL
QA_DB_TYPE=postgres npm test
```

## Variables de entorno

Todas con valores sintéticos en `.env.example`. **Ninguna credencial real se versiona.**

| Variable | Para qué |
| --- | --- |
| `QA_BASE_URL` | Punto de entrada del SUT (Nginx). Por defecto `http://localhost`. |
| `QA_DB_TYPE` | Motor con el que se etiqueta la corrida: `mongo` o `postgres`. |
| `QA_ADMIN_USER` / `QA_ADMIN_PASSWORD` | Usuario sintético con rol `admin`. |
| `QA_USER_USER` / `QA_USER_PASSWORD` | Usuario sintético con rol `user`. |
| `QA_USER2_USER` / `QA_USER2_PASSWORD` | Segundo usuario `user`, para los casos de acceso horizontal. |
| `QA_REDIS_URL` | Redis, para afirmar sobre claves y TTL en las pruebas de caché. |
