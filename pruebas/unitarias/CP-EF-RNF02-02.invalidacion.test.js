/**
 * @fileoverview CP-EF-RNF02-02 (negativo) y CP-EF-RNF02-03 (frontera).
 */

const fs = require("fs");
const {
  SUT,
  createFakeRedis,
  createMockReq,
  createMockRes,
} = require("../helpers/sut");

describe("RNF-02 | Invalidacion de cache tras mutaciones (CP-EF-RNF02-02 y -03)", () => {
  let fake;
  let cacheModule;

  beforeEach(() => {
    jest.resetModules();
    fake = createFakeRedis({
      keysReturns: ["cache:GET:/restaurants", "cache:GET:/restaurants/1"],
    });
    jest.doMock(SUT.redisConfig, () => ({
      client: fake.client,
      connectRedis: fake.connectRedis,
    }));
    cacheModule = require(SUT.cacheMiddleware);
  });

  it("usado como middleware de Express, invalida las claves del patron tras una respuesta exitosa", async () => {
    const { invalidateOnSuccess } = cacheModule;
    const middleware = invalidateOnSuccess("cache:GET:/restaurants*");

    const req = createMockReq({ method: "POST" });
    const res = createMockRes();
    const next = jest.fn();

    await middleware(req, res, next);
    expect(next).toHaveBeenCalled();

    res.status(201);
    await res.json({ id: 1, name: "Restaurante sintetico QA" });

    expect(fake.calls.keys).toEqual(["cache:GET:/restaurants*"]);
    expect(fake.client.del).toHaveBeenCalledTimes(1);
  });

  it("no invalida cuando la mutacion falla (status >= 400)", async () => {
    const { invalidateOnSuccess } = cacheModule;
    const middleware = invalidateOnSuccess("cache:GET:/restaurants*");

    const req = createMockReq({ method: "POST" });
    const res = createMockRes();
    await middleware(req, res, jest.fn());

    res.status(400);
    await res.json({ error: "Name is required" });

    expect(fake.calls.keys).toEqual([]);
    expect(fake.client.del).not.toHaveBeenCalled();
  });

  it.failing(
    "CP-EF-RNF02-02: tal como las rutas del API lo invocan, la mutacion debe invalidar la cache del recurso",
    async () => {
      const { invalidateOnSuccess } = cacheModule;

      await invalidateOnSuccess("cache:GET:/restaurants*");

      expect(fake.client.keys).toHaveBeenCalledWith("cache:GET:/restaurants*");
      expect(fake.client.del).toHaveBeenCalled();
    },
  );

  it("causa raiz de D-EF-01: invalidateOnSuccess es una fabrica de middleware, no una accion", async () => {
    const { invalidateOnSuccess } = cacheModule;

    const resultado = await invalidateOnSuccess("cache:GET:/restaurants*");
    expect(typeof resultado).toBe("function");
    expect(resultado).toHaveLength(3);
  });

  it("la funcion correcta para invalidar de forma imperativa es invalidateCache, y si limpia", async () => {
    const { invalidateCache } = cacheModule;
    await invalidateCache("cache:GET:/restaurants*");

    expect(fake.calls.keys).toEqual(["cache:GET:/restaurants*"]);
    expect(fake.client.del).toHaveBeenCalledWith([
      "cache:GET:/restaurants",
      "cache:GET:/restaurants/1",
    ]);
  });

  it("DEFECTO D-EF-01: las tres rutas mutables del API usan la forma incorrecta (archivo y linea)", () => {
    const archivos = {
      "routes/restaurantsRoutes.js": SUT.restaurantsRoutes,
      "routes/productsRoutes.js": SUT.productsRoutes,
      "routes/menusRoutes.js": SUT.menusRoutes,
    };

    const ocurrencias = [];
    for (const [nombre, ruta] of Object.entries(archivos)) {
      fs.readFileSync(ruta, "utf8")
        .split(/\r?\n/)
        .forEach((linea, i) => {
          if (/await\s+invalidateOnSuccess\(/.test(linea)) {
            ocurrencias.push(`${nombre}:${i + 1}`);
          }
        });
    }

    console.log(
      "[D-EF-01] Ocurrencias de la invocacion incorrecta:",
      ocurrencias.join(", "),
    );
    expect(ocurrencias).toHaveLength(9);
  });

  it.failing(
    "CP-EF-RNF02-03 (frontera): la clave de cache debe distinguir a quien consulta",
    async () => {
      const { cache } = cacheModule;
      const middleware = cache(300);

      const resUser = createMockRes();
      await middleware(
        createMockReq({
          originalUrl: "/restaurants",
          user: { dbId: 1, email: "p1@qa.local" },
        }),
        resUser,
        jest.fn(),
      );
      await resUser.json([{ id: 1, name: "Restaurante sintetico QA" }]);

      const resOtro = createMockRes();
      await middleware(
        createMockReq({
          originalUrl: "/restaurants",
          user: { dbId: 2, email: "p2@qa.local" },
        }),
        resOtro,
        jest.fn(),
      );
      await resOtro.json([{ id: 1, name: "Restaurante sintetico QA" }]);

      const claves = fake.calls.setEx.map((c) => c.key);
      expect(new Set(claves).size).toBe(2);
    },
  );

  it("CP-EF-RNF02-01 (camino feliz): el TTL con el que se guarda es el declarado por la ruta", async () => {
    const { cache } = cacheModule;
    const middleware = cache(300);

    const res = createMockRes();
    await middleware(
      createMockReq({ originalUrl: "/restaurants" }),
      res,
      jest.fn(),
    );
    await res.json([{ id: 1, name: "Restaurante sintetico QA" }]);

    expect(fake.calls.setEx).toHaveLength(1);
    expect(fake.calls.setEx[0].ttl).toBe(300);
    expect(fake.calls.setEx[0].key).toBe("cache:GET:/restaurants");
  });

  it("solo se cachean peticiones GET: una mutacion no escribe en Redis", async () => {
    const { cache } = cacheModule;
    const middleware = cache(300);
    const next = jest.fn();

    await middleware(
      createMockReq({ method: "POST", originalUrl: "/restaurants" }),
      createMockRes(),
      next,
    );

    expect(next).toHaveBeenCalled();
    expect(fake.client.get).not.toHaveBeenCalled();
    expect(fake.client.setEx).not.toHaveBeenCalled();
  });
});
