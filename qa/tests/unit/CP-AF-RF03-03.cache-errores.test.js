/**
 * @fileoverview CP-AF-RF03-03 (frontera) y CP-EF-RNF02-04 (negativo).

 */

const {
  SUT,
  createFakeRedis,
  createMockReq,
  createMockRes,
} = require("../helpers/sut");

function manejadorGlobalDeErrores(err, req, res, AppError) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  return res.status(500).json({ error: "Internal server error" });
}

describe("RF-03 y RNF-02 | Respuestas de error en un GET cacheado", () => {
  let fake;
  let cacheModule;
  let errores;

  function cargarSut(opcionesRedis = {}) {
    jest.resetModules();
    fake = createFakeRedis(opcionesRedis);
    jest.doMock(SUT.redisConfig, () => ({
      client: fake.client,
      connectRedis: fake.connectRedis,
    }));
    cacheModule = require(SUT.cacheMiddleware);
    errores = require(SUT.errors);
  }

  it.failing(
    "CP-AF-RF03-03: un 404 de GET /restaurants/:id no debe almacenarse en Redis",
    async () => {
      cargarSut();
      const { cache } = cacheModule;
      const { NotFoundError, AppError } = errores;

      const req = createMockReq({ originalUrl: "/restaurants/999999" });
      const res = createMockRes();
      const next = jest.fn();

      await cache(300)(req, res, next);
      expect(next).toHaveBeenCalled();

      manejadorGlobalDeErrores(
        new NotFoundError("Restaurant not found"),
        req,
        res,
        AppError,
      );

      expect(fake.calls.setEx).toHaveLength(0);
    },
  );

  it.failing(
    "CP-EF-RNF02-04: una respuesta servida desde cache debe conservar su status original",
    async () => {
      cargarSut({
        getReturns: JSON.stringify({ error: "Restaurant not found" }),
      });
      const { cache } = cacheModule;

      const req = createMockReq({ originalUrl: "/restaurants/999999" });
      const res = createMockRes();
      const next = jest.fn();

      await cache(300)(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(fake.calls.get).toEqual(["cache:GET:/restaurants/999999"]);

      expect(res.sent).toEqual({ error: "Restaurant not found" });
      expect(res.statusCode).toBe(404);
    },
  );

  it.failing(
    "un 500 por identificador invalido tampoco debe cachearse",
    async () => {
      cargarSut();
      const { cache } = cacheModule;
      const { AppError } = errores;

      const req = createMockReq({ originalUrl: "/restaurants/no-es-un-id" });
      const res = createMockRes();
      await cache(300)(req, res, jest.fn());

      manejadorGlobalDeErrores(
        new TypeError("input must be a 24 character hex string"),
        req,
        res,
        AppError,
      );

      expect(res.statusCode).toBe(500);

      expect(fake.calls.setEx).toHaveLength(0);
    },
  );

  it("tolerancia a fallos: si Redis falla, la peticion continua sin propagar el error", async () => {
    jest.resetModules();
    const clienteRoto = {
      isOpen: false,
      get: jest.fn(async () => {
        throw new Error("ECONNREFUSED 127.0.0.1:6379");
      }),
      setEx: jest.fn(),
      keys: jest.fn(),
      del: jest.fn(),
      on: jest.fn(),
    };
    jest.doMock(SUT.redisConfig, () => ({
      client: clienteRoto,
      connectRedis: jest.fn(async () => {
        throw new Error("ECONNREFUSED 127.0.0.1:6379");
      }),
    }));
    const { cache } = require(SUT.cacheMiddleware);

    const req = createMockReq({ originalUrl: "/restaurants" });
    const res = createMockRes();
    const next = jest.fn();

    await cache(300)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.sent).toBeNull();
  });
});
