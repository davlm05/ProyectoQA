/**
 * @fileoverview Pruebas de nivel sistema (punta a punta) del alcance de Naomi Ilama.
 * Responsable: Naomi Ilama Gamboa.
 */

const { test, expect } = require("@playwright/test")

const BASE = process.env.QA_BASE_URL || "http://localhost"
const FECHA = "2026-12-21T20:00:00.000Z"

let tokenUsuario
let tokenAdmin
let restauranteId
let menuId
let productoId

function idDe(recurso) {
    if (!recurso) return undefined
    return recurso.id !== undefined ? recurso.id : recurso._id
}

async function login(request, usuario, clave) {
    const r = await request.post(`${BASE}/api/auth/login`, { data: { username: usuario, password: clave } })
    expect(r.status(), `login de ${usuario}`).toBe(200)
    return (await r.json()).access_token
}

test.beforeAll(async ({ request }) => {
    tokenAdmin = await login(request, process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
    tokenUsuario = await login(request, process.env.QA_USER_USER, process.env.QA_USER_PASSWORD)

    const cabeceras = { Authorization: `Bearer ${tokenAdmin}` }
    const restaurantes = await (await request.get(`${BASE}/api/restaurants`, { headers: cabeceras })).json()
    restauranteId = idDe(restaurantes[0])
    const menus = await (await request.get(`${BASE}/api/menus`, { headers: cabeceras })).json()
    const menu = menus.find(m => String(m.restaurant_id || m.restaurantId) === String(restauranteId)) || menus[0]
    menuId = idDe(menu)
    const productos = await (await request.get(`${BASE}/api/products`, { headers: cabeceras })).json()
    const producto = productos.find(p => String(p.menu_id || p.menuId) === String(menuId)) || productos[0]
    productoId = producto.product_id || producto.id
})

test.describe("RF-07 y RF-08 | Flujos de punta a punta", () => {

    test("CP-AF-RF07-01 (camino feliz): reservar, consultar, modificar y cancelar como propietario", async ({ request }) => {
        const cabeceras = { Authorization: `Bearer ${tokenUsuario}` }

        const creacion = await request.post(`${BASE}/api/reservations`, {
            headers: cabeceras,
            data: { restaurantId: String(restauranteId), partySize: 2, reservationDate: FECHA, notes: "reserva sintetica e2e" }
        })
        expect(creacion.status()).toBe(201)
        const id = idDe(await creacion.json())

        const consulta = await request.get(`${BASE}/api/reservations/${id}`, { headers: cabeceras })
        expect(consulta.status()).toBe(200)

        const modificacion = await request.put(`${BASE}/api/reservations/${id}`, {
            headers: cabeceras,
            data: { partySize: 5, reservationDate: FECHA, notes: "reserva sintetica e2e" }
        })
        expect(modificacion.status(), "el propietario debe poder modificar su reservacion").toBe(200)

        const cancelacion = await request.delete(`${BASE}/api/reservations/${id}`, { headers: cabeceras })
        expect(cancelacion.status(), "el propietario debe poder cancelar su reservacion").toBe(200)
    })

    test("CP-AF-RF07-17 (negativo): sin token, modificar o cancelar una reservacion responde 401", async ({ request }) => {
        const creacion = await request.post(`${BASE}/api/reservations`, {
            headers: { Authorization: `Bearer ${tokenUsuario}` },
            data: { restaurantId: String(restauranteId), partySize: 2, reservationDate: FECHA }
        })
        const id = idDe(await creacion.json())

        const sinToken = await request.put(`${BASE}/api/reservations/${id}`, { data: { partySize: 3 } })
        expect(sinToken.status()).toBe(401)

        const borradoSinToken = await request.delete(`${BASE}/api/reservations/${id}`)
        expect(borradoSinToken.status()).toBe(401)
    })

    test("CP-AF-RF08-14 (camino feliz): crear un pedido, consultarlo y cambiar su estado", async ({ request }) => {
        const cabeceras = { Authorization: `Bearer ${tokenUsuario}` }

        const creacion = await request.post(`${BASE}/api/orders`, {
            headers: cabeceras,
            data: {
                restaurantId: String(restauranteId),
                pickup: false,
                items: [{ menuId: String(menuId), productId: String(productoId), quantity: 3 }]
            }
        })
        expect(creacion.status()).toBe(201)
        const pedido = await creacion.json()
        const id = idDe(pedido)
        expect(Number(pedido.total)).toBeGreaterThan(0)

        const consulta = await request.get(`${BASE}/api/orders/${id}`, { headers: cabeceras })
        expect(consulta.status()).toBe(200)

        const actualizacion = await request.put(`${BASE}/api/orders/${id}`, {
            headers: { Authorization: `Bearer ${tokenAdmin}` },
            data: { status: "confirmed" }
        })
        expect(actualizacion.status()).toBe(200)
        const despues = await (await request.get(`${BASE}/api/orders/${id}`, { headers: cabeceras })).json()
        expect(despues.status).toBe("confirmed")
    })

    test("CP-AF-RF08-15 (negativo): un pedido sin items se rechaza con 400 y sin token con 401", async ({ request }) => {
        const sinItems = await request.post(`${BASE}/api/orders`, {
            headers: { Authorization: `Bearer ${tokenUsuario}` },
            data: { restaurantId: String(restauranteId), items: [] }
        })
        expect(sinItems.status()).toBe(400)

        const sinToken = await request.post(`${BASE}/api/orders`, {
            data: { restaurantId: String(restauranteId), items: [{ productId: String(productoId), quantity: 1 }] }
        })
        expect(sinToken.status()).toBe(401)
    })

    test("CP-FLX-RNF05-16 (frontera): el sistema debe exigir el cuerpo del pedido que documenta Swagger", async ({ page, request }) => {
        // La pantalla de Swagger es la unica especificacion escrita del contrato de la API.
        await page.goto(`${BASE}/api/docs/`, { waitUntil: "domcontentloaded" })
        await expect(page.locator("#swagger-ui")).toBeVisible()

        // swagger-ui-express inyecta la especificacion en swagger-ui-init.js.
        const texto = await (await request.get(`${BASE}/api/docs/swagger-ui-init.js`)).text()
        const bruto = /"swaggerDoc":\s*(\{[\s\S]*?\}),\n\s*"customOptions"/.exec(texto)
        expect(bruto, "no se pudo leer la especificacion servida por Swagger").not.toBeNull()
        const especificacion = JSON.parse(bruto[1])

        const item = especificacion.paths["/orders"].post
            .requestBody.content["application/json"].schema.properties.items.items
        expect(item.required).toEqual(expect.arrayContaining(["menuId", "productId", "quantity"]))

        // Si la documentacion declara menuId obligatorio, omitirlo debe ser un 400.
        const sinMenuId = await request.post(`${BASE}/api/orders`, {
            headers: { Authorization: `Bearer ${tokenUsuario}` },
            data: { restaurantId: String(restauranteId), items: [{ productId: String(productoId), quantity: 1 }] }
        })
        expect(sinMenuId.status(), "omitir un campo obligatorio del cuerpo documentado debe responder 400").toBe(400)
    })
})
