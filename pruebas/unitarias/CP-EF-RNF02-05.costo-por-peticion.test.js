/**
 * @fileoverview CP-EF-RNF02-05 (no funcional). Requerimiento: RNF-02 (cache en Redis),
 */

const { SUT } = require("../helpers/sut");
const path = require("path");

const RUTA_KEYCLOAK_SERVICE = path.join(
  SUT.apiSrc,
  "services",
  "keycloakService.js",
);
const RUTA_PROTECT = path.join(SUT.apiSrc, "middlewares", "keycloakProtect.js");

const JWKS_SINTETICO = JSON.stringify({
  keys: [
    {
      kid: "llave-sintetica-qa",
      kty: "RSA",
      n: "bm8tZXMtdW5hLWxsYXZlLXJlYWw",
      e: "AQAB",
    },
  ],
});

function instalarDobleHttp(registro) {
  const { EventEmitter } = require("events");
  jest.doMock("http", () => ({
    request: (options, callback) => {
      registro.push(
        `${options.method} ${options.hostname}:${options.port}${options.path}`,
      );
      const res = new EventEmitter();
      res.statusCode = 200;
      process.nextTick(() => {
        callback(res);
        res.emit("data", JWKS_SINTETICO);
        res.emit("end");
      });
      const req = new EventEmitter();
      req.write = () => {};
      req.end = () => {};
      return req;
    },
  }));
}

describe("RNF-02 y EP-01 | Costo remoto de una peticion protegida (CP-EF-RNF02-05)", () => {
  const envOriginal = { ...process.env };
  let registro;

  beforeEach(() => {
    jest.resetModules();
    registro = [];
    process.env.KEYCLOAK_URL = "http://keycloak:8080";
    process.env.KEYCLOAK_REALM = "restaurant-realm";
    instalarDobleHttp(registro);
  });

  afterEach(() => {
    process.env = { ...envOriginal };
  });

  it.failing(
    "CP-EF-RNF02-05: las llaves publicas del realm deben descargarse una vez y quedar en cache",
    async () => {
      const keycloakService = require(RUTA_KEYCLOAK_SERVICE);

      await keycloakService.getPublicCerts();
      await keycloakService.getPublicCerts();
      await keycloakService.getPublicCerts();

      expect(registro[0]).toBe(
        "GET keycloak:8080/realms/restaurant-realm/protocol/openid-connect/certs",
      );
      expect(registro).toHaveLength(1);
    },
  );

  it("medicion del costo: cada peticion protegida dispara un viaje de red a Keycloak", async () => {
    const keycloakProtectFactory = require(RUTA_PROTECT);
    const protect = keycloakProtectFactory();

    const hacerPeticion = async () => {
      const res = {
        statusCode: 200,
        enviado: null,
        status(c) {
          this.statusCode = c;
          return this;
        },
        send(b) {
          this.enviado = b;
          return this;
        },
      };
      await protect(
        { headers: { authorization: "Bearer token-sintetico-invalido" } },
        res,
        jest.fn(),
      );
      return res;
    };

    const r1 = await hacerPeticion();
    const r2 = await hacerPeticion();

    expect(r1.statusCode).toBe(401);
    expect(r2.statusCode).toBe(401);

    expect(registro).toHaveLength(2);
  });

  it("sin cabecera Authorization el rechazo es inmediato y no hay viaje a Keycloak (linea base de comparacion)", async () => {
    const keycloakProtectFactory = require(RUTA_PROTECT);
    const protect = keycloakProtectFactory();

    const res = {
      statusCode: 200,
      status(c) {
        this.statusCode = c;
        return this;
      },
      send() {
        return this;
      },
    };
    await protect({ headers: {} }, res, jest.fn());

    expect(res.statusCode).toBe(401);
    expect(registro).toHaveLength(0);
  });
});
