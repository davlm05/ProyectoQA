/**
 * @fileoverview Reproduccion controlada del hallazgo D-FLX-03
 */

const fs = require("fs")
const path = require("path")
const { peticion, iniciarSesion, idDe } = require("../tests/helpers/sut")

const FASE = process.argv[2] || "antes"
const SALIDA = path.resolve(__dirname, "../..", "evidencia", "equivalencia-motores", "cache-cruzada.txt")

async function main() {
    const token = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
    const productos = await peticion("GET", "/api/products", { token })
    const primero = productos.body[0] || {}
    const idProducto = String(primero.product_id || primero.id || "")
    const forma = Object.keys(primero).sort().join(",")

    const restaurantes = await peticion("GET", "/api/restaurants", { token })
    const idRestaurante = String(idDe(restaurantes.body[0]))

    const pedido = await peticion("POST", "/api/orders", {
        token,
        body: { restaurantId: idRestaurante, items: [{ productId: idProducto, quantity: 1 }] }
    })

    const lineas = [
        `--- fase: ${FASE} (${new Date().toISOString()})`,
        `  DB_TYPE declarado para la fase: ${process.env.QA_DB_TYPE || "(no declarado)"}`,
        `  GET /api/products -> status ${productos.status}, ${Array.isArray(productos.body) ? productos.body.length : "?"} elementos`,
        `  primer producto: id="${idProducto}" campos=[${forma}]`,
        `  POST /api/orders con ese id -> status ${pedido.status} ${JSON.stringify(pedido.body).slice(0, 120)}`,
        ""
    ]
    fs.appendFileSync(SALIDA, lineas.join("\n"), "utf8")
    console.log(lineas.join("\n"))
}

main().catch(e => { console.error(e); process.exit(1) })
