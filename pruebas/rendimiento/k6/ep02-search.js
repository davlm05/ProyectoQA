import http from "k6/http";
import { check } from "k6";
import { Trend } from "k6/metrics";

const BASE = __ENV.QA_BASE_URL || "http://localhost";

const TERMINO_FIJO = "pizza";

const TERMINOS = [
  "pollo",
  "ensalada",
  "postre",
  "bebida",
  "pasta",
  "sopa",
  "taco",
  "arroz",
];

const latenciaCacheada = new Trend("ep02_latencia_cacheada", true);
const latenciaNoCacheada = new Trend("ep02_latencia_no_cacheada", true);

export const options = {
  stages: [
    { duration: "2m", target: 10 },
    { duration: "2m", target: 25 },
    { duration: "2m", target: 50 },
  ],
  thresholds: {
    "http_req_duration{endpoint:search}": ["p(95)<500"],
    "http_req_failed{endpoint:search}": ["rate<0.01"],
  },
};

export default function () {
  const esCacheada = __ITER % 2 === 0;
  const termino = esCacheada
    ? TERMINO_FIJO
    : `${TERMINOS[__ITER % TERMINOS.length]}${__VU}`;

  const respuesta = http.get(
    `${BASE}/search/products?q=${encodeURIComponent(termino)}`,
    {
      tags: {
        endpoint: "search",
        ruta: esCacheada ? "cacheada" : "no-cacheada",
      },
    },
  );

  if (esCacheada) {
    latenciaCacheada.add(respuesta.timings.duration);
  } else {
    latenciaNoCacheada.add(respuesta.timings.duration);
  }

  check(respuesta, {
    "status 200": (r) => r.status === 200,
    "el cuerpo es una lista": (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });
}
