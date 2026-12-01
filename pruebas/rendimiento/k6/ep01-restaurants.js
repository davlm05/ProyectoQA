import http from "k6/http";
import { check, fail } from "k6";
import { Trend, Rate } from "k6/metrics";

const BASE = __ENV.QA_BASE_URL || "http://localhost";
const USUARIO = __ENV.QA_ADMIN_USER;
const CLAVE = __ENV.QA_ADMIN_PASSWORD;

const latenciaRestaurantes = new Trend("ep01_latencia_restaurantes", true);
const respuestasValidas = new Rate("ep01_respuestas_validas");

export const options = {
  stages: [
    { duration: "2m", target: 10 },
    { duration: "2m", target: 25 },
    { duration: "2m", target: 50 },
  ],
  thresholds: {
    "http_req_duration{endpoint:restaurants}": ["p(95)<500"],
    "http_req_failed{endpoint:restaurants}": ["rate<0.01"],
    ep01_respuestas_validas: ["rate>0.99"],
  },

  discardResponseBodies: false,
};

function iniciarSesion() {
  const respuesta = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ username: USUARIO, password: CLAVE }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { endpoint: "login" },
    },
  );
  const cuerpo = respuesta.json();
  return cuerpo && (cuerpo.access_token || cuerpo.token);
}

export function setup() {
  if (!USUARIO || !CLAVE) {
    fail(
      "Faltan QA_ADMIN_USER y QA_ADMIN_PASSWORD. Usar credenciales sinteticas (ver qa/.env.example).",
    );
  }

  const token = iniciarSesion();
  if (!token) {
    fail("El login respondio sin token: no se puede ejecutar EP-01.");
  }

  return { token };
}

let tokenVU = null;
let renovaciones = 0;

export default function (datos) {
  if (tokenVU === null) {
    tokenVU = datos.token;
  }

  let respuesta = http.get(`${BASE}/api/restaurants`, {
    headers: { Authorization: `Bearer ${tokenVU}` },
    tags: { endpoint: "restaurants" },
  });

  if (respuesta.status === 401) {
    const nuevo = iniciarSesion();
    if (nuevo) {
      tokenVU = nuevo;
      renovaciones++;
      respuesta = http.get(`${BASE}/api/restaurants`, {
        headers: { Authorization: `Bearer ${tokenVU}` },
        tags: { endpoint: "restaurants" },
      });
    }
  }

  latenciaRestaurantes.add(respuesta.timings.duration);

  const ok = check(respuesta, {
    "status 200": (r) => r.status === 200,
    "el cuerpo es una lista": (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });

  respuestasValidas.add(ok);
}

export function teardown() {
  console.log(
    `EP-01: renovaciones de token por caducidad durante la corrida: ${renovaciones}`,
  );
}
