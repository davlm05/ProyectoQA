import http from "k6/http";
import { fail } from "k6";
import { Trend } from "k6/metrics";

const BASE = __ENV.QA_BASE_URL || "http://localhost";
const USUARIO = __ENV.QA_ADMIN_USER;
const CLAVE = __ENV.QA_ADMIN_PASSWORD;

const latenciaBase = new Trend("desglose_base_health", true);
const latenciaJwks = new Trend("desglose_con_jwks_401", true);
const latenciaCompleta = new Trend("desglose_completa_200", true);

export const options = {
  vus: 25,
  duration: "90s",
};

function iniciarSesion() {
  const r = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ username: USUARIO, password: CLAVE }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { endpoint: "login" },
    },
  );
  const c = r.json();
  return c && (c.access_token || c.token);
}

export function setup() {
  if (!USUARIO || !CLAVE) {
    fail("Faltan QA_ADMIN_USER y QA_ADMIN_PASSWORD (datos sinteticos).");
  }
  const token = iniciarSesion();
  if (!token) fail("El login respondio sin token.");
  return { token };
}

let tokenVU = null;

export default function (datos) {
  if (tokenVU === null) tokenVU = datos.token;

  const base = http.get(`${BASE}/health`, { tags: { poblacion: "base" } });
  latenciaBase.add(base.timings.duration);

  const conJwks = http.get(`${BASE}/api/restaurants`, {
    headers: { Authorization: "Bearer token-sintetico-invalido" },
    tags: { poblacion: "jwks" },
  });
  latenciaJwks.add(conJwks.timings.duration);

  let completa = http.get(`${BASE}/api/restaurants`, {
    headers: { Authorization: `Bearer ${tokenVU}` },
    tags: { poblacion: "completa" },
  });
  if (completa.status === 401) {
    const nuevo = iniciarSesion();
    if (nuevo) {
      tokenVU = nuevo;
      completa = http.get(`${BASE}/api/restaurants`, {
        headers: { Authorization: `Bearer ${tokenVU}` },
        tags: { poblacion: "completa" },
      });
    }
  }
  latenciaCompleta.add(completa.timings.duration);
}
