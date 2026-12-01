/**
 * @fileoverview Pruebas de integracion del alcance de Naomi Ilama: RF-07 (propiedad de la
 * reservacion), RF-08 (creacion de pedidos) y RNF-05 (equivalencia entre motores).
 */

const { peticion, iniciarSesion, idDe } = require("../helpers/sut")
const estado = require("../helpers/estado")

const AMBIENTE = Boolean(process.env.QA_USER_USER && process.env.QA_ADMIN_USER)
const bloque = AMBIENTE ? describe : describe.skip

const FECHA = "2026-12-20T19:00:00.000Z"

let tokenUsuario
let tokenOtro
let tokenAdmin
let restaurante
let menu
let producto
let idUsuarioLocal

/** Registra al segundo usuario sintetico si todavia no existe. */
async function asegurarSegundoUsuario() {
    const usuario = process.env.QA_USER2_USER
    const clave = process.env.QA_USER2_PASSWORD
    try {
        return await iniciarSesion(usuario, clave)
    } catch {
        await peticion("POST", "/api/auth/register", {
            body: { username: usuario, email: `${usuario}@qa.local`, password: clave, role: "user" }
        })
        return await iniciarSesion(usuario, clave)
    }
}

async function crearReservacion() {
    const r = await peticion("POST", "/api/reservations", {
        token: tokenUsuario,
        body: { restaurantId: String(idDe(restaurante)), partySize: 2, reservationDate: FECHA, notes: "reserva sintetica" }
    })
    expect(r.status).toBe(201)
    return idDe(r.body)
}

beforeAll(async () => {
    if (!AMBIENTE) return
    tokenAdmin = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
    tokenUsuario = await iniciarSesion(process.env.QA_USER_USER, process.env.QA_USER_PASSWORD)
    tokenOtro = await asegurarSegundoUsuario()

    const restaurantes = await peticion("GET", "/api/restaurants", { token: tokenAdmin })
    restaurante = restaurantes.body[0]
    const menus = await peticion("GET", "/api/menus", { token: tokenAdmin })
    menu = menus.body.find(m => String(m.restaurant_id || m.restaurantId) === String(idDe(restaurante))) || menus.body[0]
    const productos = await peticion("GET", "/api/products", { token: tokenAdmin })
    producto = productos.body.find(p => String(p.menu_id || p.menuId) === String(idDe(menu))) || productos.body[0]

    
    
    await peticion("GET", "/api/restaurants", { token: tokenUsuario })
    const usuarioLocal = await estado.leerUsuario(process.env.QA_USER_USER)
    idUsuarioLocal = estado.idUsuario(usuarioLocal)
    expect(idUsuarioLocal).toBeDefined()
}, 60000)

afterAll(async () => {
    await estado.cerrar()
})

bloque(`RF-07, RF-08 y RNF-05 | Efecto de lado con DB_TYPE=${estado.MOTOR}`, () => {

    it("CP-FLX-RNF05-13 (frontera): la reservacion creada queda a nombre del usuario autenticado", async () => {
        const id = await crearReservacion()
        const guardada = await estado.leerReservacion(id)

        expect(guardada).not.toBeNull()
        expect(String(guardada.user_id)).toBe(String(idUsuarioLocal))
    })

    it("CP-AF-RF07-11 (camino feliz): el propietario modifica su reservacion y el cambio queda persistido", async () => {
        const id = await crearReservacion()

        const r = await peticion("PUT", `/api/reservations/${id}`, {
            token: tokenUsuario,
            body: { partySize: 6, reservationDate: FECHA, notes: "reserva sintetica" }
        })
        expect(r.status).toBe(200)

        const guardada = await estado.leerReservacion(id)
        expect(Number(guardada.party_size)).toBe(6)
    })

    it("CP-AF-RF07-12 (negativo): otra persona no puede cancelar la reservacion y el estado no cambia", async () => {
        const id = await crearReservacion()

        const r = await peticion("DELETE", `/api/reservations/${id}`, { token: tokenOtro })
        expect(r.status).toBe(403)

        const guardada = await estado.leerReservacion(id)
        expect(guardada.status).toBe("active")
    })

    it("CP-AF-RF07-13 (camino feliz): el propietario cancela su reservacion y queda cancelada en la base", async () => {
        const id = await crearReservacion()

        const r = await peticion("DELETE", `/api/reservations/${id}`, { token: tokenUsuario })
        expect(r.status).toBe(200)

        const guardada = await estado.leerReservacion(id)
        expect(guardada.status).toBe("cancelled")
    })

    it("CP-AF-RF07-14 (negativo): una reservacion cancelada no sigue apareciendo en el listado", async () => {
        const id = await crearReservacion()
        await peticion("DELETE", `/api/reservations/${id}`, { token: tokenUsuario })

        const listado = await peticion("GET", "/api/reservations", { token: tokenUsuario })
        expect(listado.status).toBe(200)
        const sigue = listado.body.some(r => String(idDe(r)) === String(id))
        expect(sigue).toBe(false)
    })

    it("CP-AF-RF07-15 (negativo): una reservacion inexistente responde 404 y no 403 ni 500", async () => {
        const inexistente = estado.MOTOR === "mongo" ? "507f1f77bcf86cd799439099" : "99999999"

        const r = await peticion("PUT", `/api/reservations/${inexistente}`, {
            token: tokenUsuario,
            body: { partySize: 3, reservationDate: FECHA, notes: "x" }
        })
        expect(r.status).toBe(404)
    })

    it("CP-AF-RF07-16 (frontera): un identificador con formato invalido responde 400 o 404, nunca 500", async () => {
        const r = await peticion("DELETE", "/api/reservations/no-es-un-id", { token: tokenUsuario })
        expect([400, 404]).toContain(r.status)
    })

    it("CP-AF-RF08-10 (camino feliz): el pedido con un item queda persistido con su total y sus items", async () => {
        const antes = await estado.contarPedidos()

        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: {
                restaurantId: String(idDe(restaurante)),
                pickup: true,
                items: [{ menuId: String(idDe(menu)), productId: String(producto.product_id || producto.id), quantity: 2 }]
            }
        })
        expect(r.status).toBe(201)

        const guardado = await estado.leerPedido(idDe(r.body))
        expect(guardado).not.toBeNull()
        expect(Number(guardado.total)).toBe(Number(producto.price) * 2)
        expect(guardado.items).toHaveLength(1)
        expect(await estado.contarPedidos()).toBe(antes + 1)
    })

    it("CP-AF-RF08-11 (negativo): un pedido sin items se rechaza con 400 y no se persiste nada", async () => {
        const antes = await estado.contarPedidos()

        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: { restaurantId: String(idDe(restaurante)), items: [] }
        })

        expect(r.status).toBe(400)
        expect(await estado.contarPedidos()).toBe(antes)
    })

    it("CP-AF-RF08-12 (negativo): un item sin menuId incumple el cuerpo documentado y debe rechazarse con 400", async () => {
        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: {
                restaurantId: String(idDe(restaurante)),
                items: [{ productId: String(producto.product_id || producto.id), quantity: 1 }]
            }
        })

        expect(r.status).toBe(400)
    })

    it("CP-AF-RF08-16 (frontera): un pedido no debe aceptar productos que no pertenecen al restaurante indicado", async () => {
        const restaurantes = await peticion("GET", "/api/restaurants", { token: tokenAdmin })
        const otro = restaurantes.body.find(r => String(idDe(r)) !== String(idDe(restaurante)))

        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: {
                restaurantId: String(idDe(otro)),
                items: [{ menuId: String(idDe(menu)), productId: String(producto.product_id || producto.id), quantity: 1 }]
            }
        })

        expect([400, 404]).toContain(r.status)
    })

    it("CP-FLX-RNF05-14 (frontera): el pedido queda a nombre del usuario autenticado", async () => {
        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: {
                restaurantId: String(idDe(restaurante)),
                items: [{ menuId: String(idDe(menu)), productId: String(producto.product_id || producto.id), quantity: 1 }]
            }
        })
        expect(r.status).toBe(201)

        const guardado = await estado.leerPedido(idDe(r.body))
        expect(String(guardado.user_id)).toBe(String(idUsuarioLocal))
    })

    it("CP-AF-RF08-13 (negativo): un producto inexistente no debe producir un error no controlado", async () => {
        const inexistente = estado.MOTOR === "mongo" ? "507f1f77bcf86cd799439099" : "99999999"

        const r = await peticion("POST", "/api/orders", {
            token: tokenUsuario,
            body: {
                restaurantId: String(idDe(restaurante)),
                items: [{ menuId: String(idDe(menu)), productId: inexistente, quantity: 1 }]
            }
        })

        expect([400, 404]).toContain(r.status)
    })
})
