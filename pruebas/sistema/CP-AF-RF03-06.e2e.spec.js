/**
 * @fileoverview CP-AF-RF03-06 y CP-AF-RF05-06.
 */

const { test, expect, request } = require("@playwright/test");

const BASE = process.env.QA_BASE_URL || "http://localhost";

async function iniciarSesion(usuario, clave) {
  const api = await request.newContext({ baseURL: BASE });
  const respuesta = await api.post("/api/auth/login", {
    data: { username: usuario, password: clave },
  });
  expect(
    respuesta.status(),
    "el login del usuario sintetico debe responder 200",
  ).toBe(200);
  const cuerpo = await respuesta.json();
  const token = cuerpo.access_token || cuerpo.token;
  expect(token, "el login debe devolver un token").toBeTruthy();
  return { api, token };
}

test.describe("RF-03 y RF-05 | Flujo punta a punta del catalogo", () => {
  test("CP-AF-RF03-06 (camino feliz): un admin crea, lee y elimina un restaurante", async () => {
    const { api, token } = await iniciarSesion(
      process.env.QA_ADMIN_USER,
      process.env.QA_ADMIN_PASSWORD,
    );
    const cabeceras = { Authorization: `Bearer ${token}` };
    const nombre = `Restaurante sintetico QA ${Date.now()}`;

    const creacion = await api.post("/api/restaurants", {
      headers: cabeceras,
      data: {
        name: nombre,
        description: "Dato sintetico",
        address: "Direccion sintetica 300",
      },
    });
    expect(creacion.status()).toBe(201);
    const creado = await creacion.json();
    const id = creado.id ?? creado._id;

    const lectura = await api.get(`/api/restaurants/${id}`, {
      headers: cabeceras,
    });
    expect(lectura.status()).toBe(200);
    expect((await lectura.json()).name).toBe(nombre);

    const borrado = await api.delete(`/api/restaurants/${id}`, {
      headers: cabeceras,
    });
    expect(borrado.status()).toBe(200);

    const lecturaPosterior = await api.get(`/api/restaurants/${id}`, {
      headers: cabeceras,
    });
    expect(lecturaPosterior.status()).toBe(404);
  });

  test("CP-AF-RF03-07 (negativo): un usuario con rol user no puede mutar el catalogo", async () => {
    const { api, token } = await iniciarSesion(
      process.env.QA_USER_USER,
      process.env.QA_USER_PASSWORD,
    );
    const cabeceras = { Authorization: `Bearer ${token}` };

    const lectura = await api.get("/api/restaurants", { headers: cabeceras });
    expect(
      lectura.status(),
      "la lectura si esta permitida a cualquier autenticado",
    ).toBe(200);

    const creacion = await api.post("/api/restaurants", {
      headers: cabeceras,
      data: {
        name: "Restaurante sintetico QA sin permiso",
        address: "Direccion sintetica 400",
      },
    });
    expect(creacion.status(), "la escritura exige rol admin").toBe(403);

    const creacionProducto = await api.post("/api/products", {
      headers: cabeceras,
      data: {
        menuId: 1,
        name: "Producto sintetico QA sin permiso",
        price: 1000,
      },
    });
    expect(creacionProducto.status()).toBe(403);
  });

  test("CP-AF-RF03-08 (negativo): sin token, la superficie del catalogo responde 401", async () => {
    const api = await request.newContext({ baseURL: BASE });

    for (const ruta of [
      "/api/restaurants",
      "/api/restaurants/1",
      "/api/products",
      "/api/products/1",
    ]) {
      const respuesta = await api.get(ruta);
      expect(respuesta.status(), `${ruta} sin token`).toBe(401);
    }
  });

  test("CP-AF-RF05-06 (camino feliz): un admin crea un producto y aparece en el listado", async () => {
    const { api, token } = await iniciarSesion(
      process.env.QA_ADMIN_USER,
      process.env.QA_ADMIN_PASSWORD,
    );
    const cabeceras = { Authorization: `Bearer ${token}` };

    const menus = await api.get("/api/menus", { headers: cabeceras });
    expect(menus.status()).toBe(200);
    const listaMenus = await menus.json();
    expect(
      listaMenus.length,
      "se requiere al menos un menu sintetico cargado",
    ).toBeGreaterThan(0);
    const menuId = listaMenus[0].id ?? listaMenus[0]._id;

    const nombre = `Producto sintetico QA ${Date.now()}`;
    const creacion = await api.post("/api/products", {
      headers: cabeceras,
      data: {
        menuId,
        name: nombre,
        description: "Dato sintetico",
        price: 2500,
        isAvailable: true,
      },
    });
    expect(creacion.status()).toBe(201);

    const listado = await api.get("/api/products", { headers: cabeceras });
    expect(listado.status()).toBe(200);
    const nombres = (await listado.json()).map((p) => p.name);
    expect(nombres).toContain(nombre);
  });

  test("CP-AF-RF05-07 (negativo): un identificador invalido responde 400 o 404, nunca 500", async () => {
    const { api, token } = await iniciarSesion(
      process.env.QA_ADMIN_USER,
      process.env.QA_ADMIN_PASSWORD,
    );
    const cabeceras = { Authorization: `Bearer ${token}` };

    const producto = await api.get("/api/products/no-es-un-id", {
      headers: cabeceras,
    });
    expect([400, 404], `productos devolvio ${producto.status()}`).toContain(
      producto.status(),
    );

    const restaurante = await api.get("/api/restaurants/no-es-un-id", {
      headers: cabeceras,
    });
    expect(
      [400, 404],
      `restaurantes devolvio ${restaurante.status()}`,
    ).toContain(restaurante.status());
  });

  test("la pantalla /api/docs carga y expone la operacion de restaurantes", async ({
    page,
  }) => {
    await page.goto(`${BASE}/api/docs/`);

    await expect(page.locator(".swagger-ui").first()).toBeVisible();
    await expect(
      page.getByText("/restaurants", { exact: false }).first(),
    ).toBeVisible();
  });
});
