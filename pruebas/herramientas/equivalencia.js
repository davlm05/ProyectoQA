/**
 * @fileoverview Bateria de equivalencia entre motores de base de datos (RNF-05, metrica M-05).
 */

const fs = require("fs")
const path = require("path")
const { peticion, iniciarSesion, idDe } = require("../tests/helpers/sut")

const MOTOR = process.env.QA_DB_TYPE || "mongo"
const FECHA = "2026-12-22T19:30:00.000Z"
const ID_INEXISTENTE = { mongo: "507f1f77bcf86cd799439099", postgres: "99999999" }[MOTOR]

function contrato(cuerpo) {
    const muestra = Array.isArray(cuerpo) ? cuerpo[0] : cuerpo
    if (muestra === null || muestra === undefined) return null
    if (typeof muestra !== "object") return typeof muestra
    const campos = {}
    for (const clave of Object.keys(muestra).sort()) {
        const valor = muestra[clave]
        campos[clave] = valor === null ? "null" : Array.isArray(valor) ? "array" : typeof valor
    }
    return campos
}

async function main() {
    const tokenAdmin = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
    const tokenUsuario = await iniciarSesion(process.env.QA_USER_USER, process.env.QA_USER_PASSWORD)
    let tokenOtro
    try {
        tokenOtro = await iniciarSesion(process.env.QA_USER2_USER, process.env.QA_USER2_PASSWORD)
    } catch {
        await peticion("POST", "/api/auth/register", {
            body: {
                username: process.env.QA_USER2_USER,
                email: `${process.env.QA_USER2_USER}@qa.local`,
                password: process.env.QA_USER2_PASSWORD,
                role: "user"
            }
        })
        tokenOtro = await iniciarSesion(process.env.QA_USER2_USER, process.env.QA_USER2_PASSWORD)
    }

    const restaurantes = await peticion("GET", "/api/restaurants", { token: tokenAdmin })
    const restaurante = restaurantes.body[0]
    const otroRestaurante = restaurantes.body.find(r => String(idDe(r)) !== String(idDe(restaurante)))
    const menus = await peticion("GET", "/api/menus", { token: tokenAdmin })
    const menu = menus.body.find(m => String(m.restaurant_id || m.restaurantId) === String(idDe(restaurante))) || menus.body[0]
    const productos = await peticion("GET", "/api/products", { token: tokenAdmin })
    const producto = productos.body.find(p => String(p.menu_id || p.menuId) === String(idDe(menu))) || productos.body[0]
    const idProducto = String(producto.product_id || producto.id)

    const itemCompleto = { menuId: String(idDe(menu)), productId: idProducto, quantity: 2 }
    const cuerpoReserva = { restaurantId: String(idDe(restaurante)), partySize: 2, reservationDate: FECHA, notes: "bateria sintetica" }

    const registro = []
    const anotar = (id, descripcion, r) => {
        registro.push({ id, descripcion, status: r.status, contrato: contrato(r.body) })
        console.log(`${id.padEnd(8)} ${String(r.status).padEnd(4)} ${descripcion}`)
    }

    
    anotar("OP-01", "GET /api/restaurants", restaurantes)
    anotar("OP-02", "GET /api/menus", menus)
    anotar("OP-03", "GET /api/products", productos)

    
    const creacion = await peticion("POST", "/api/reservations", { token: tokenUsuario, body: cuerpoReserva })
    anotar("OP-04", "POST /api/reservations (usuario)", creacion)
    const idReserva = idDe(creacion.body)

    anotar("OP-05", "GET /api/reservations/:id", await peticion("GET", `/api/reservations/${idReserva}`, { token: tokenUsuario }))
    anotar("OP-06", "PUT /api/reservations/:id (propietario)", await peticion("PUT", `/api/reservations/${idReserva}`, { token: tokenUsuario, body: { partySize: 6, reservationDate: FECHA, notes: "bateria sintetica" } }))
    anotar("OP-07", "PUT /api/reservations/:id (otra persona)", await peticion("PUT", `/api/reservations/${idReserva}`, { token: tokenOtro, body: { partySize: 9, reservationDate: FECHA, notes: "ajena" } }))
    anotar("OP-08", "DELETE /api/reservations/:id (propietario)", await peticion("DELETE", `/api/reservations/${idReserva}`, { token: tokenUsuario }))
    anotar("OP-09", "PUT /api/reservations/:id inexistente", await peticion("PUT", `/api/reservations/${ID_INEXISTENTE}`, { token: tokenUsuario, body: { partySize: 3, reservationDate: FECHA, notes: "x" } }))
    anotar("OP-10", "DELETE /api/reservations/:id con formato invalido", await peticion("DELETE", "/api/reservations/no-es-un-id", { token: tokenUsuario }))
    anotar("OP-11", "PUT /api/reservations/:id sin token", await peticion("PUT", `/api/reservations/${idReserva}`, { body: { partySize: 4 } }))

    
    const pedido = await peticion("POST", "/api/orders", { token: tokenUsuario, body: { restaurantId: String(idDe(restaurante)), pickup: true, items: [itemCompleto] } })
    anotar("OP-12", "POST /api/orders (cuerpo completo)", pedido)
    const idPedido = idDe(pedido.body)

    anotar("OP-13", "GET /api/orders/:id", await peticion("GET", `/api/orders/${idPedido}`, { token: tokenUsuario }))
    anotar("OP-14", "POST /api/orders con items vacio", await peticion("POST", "/api/orders", { token: tokenUsuario, body: { restaurantId: String(idDe(restaurante)), items: [] } }))
    anotar("OP-15", "POST /api/orders sin menuId en el item", await peticion("POST", "/api/orders", { token: tokenUsuario, body: { restaurantId: String(idDe(restaurante)), items: [{ productId: idProducto, quantity: 1 }] } }))
    anotar("OP-16", "POST /api/orders con producto inexistente", await peticion("POST", "/api/orders", { token: tokenUsuario, body: { restaurantId: String(idDe(restaurante)), items: [{ menuId: String(idDe(menu)), productId: ID_INEXISTENTE, quantity: 1 }] } }))
    anotar("OP-17", "POST /api/orders con producto de otro restaurante", await peticion("POST", "/api/orders", { token: tokenUsuario, body: { restaurantId: String(idDe(otroRestaurante)), items: [itemCompleto] } }))
    anotar("OP-18", "PUT /api/orders/:id (admin cambia estado)", await peticion("PUT", `/api/orders/${idPedido}`, { token: tokenAdmin, body: { status: "confirmed" } }))
    anotar("OP-19", "GET /api/orders", await peticion("GET", "/api/orders", { token: tokenAdmin }))

    
    anotar("OP-20", "GET /api/reservations", await peticion("GET", "/api/reservations", { token: tokenUsuario }))

    const salida = {
        motor: MOTOR,
        fecha: new Date().toISOString(),
        operaciones: registro.length,
        registro
    }
    const destino = path.resolve(__dirname, "../..", "evidencia", "equivalencia-motores", `operaciones-${MOTOR}.json`)
    fs.writeFileSync(destino, JSON.stringify(salida, null, 1), "utf8")
    console.log(`\n${registro.length} operaciones registradas en ${destino}`)
}

main().catch(e => { console.error(e); process.exit(1) })
