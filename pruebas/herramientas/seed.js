/**
 * @fileoverview Carga de datos sinteticos para las pruebas de integracion y de
 * rendimiento del alcance(RF-03, RF-05, RNF-02).
 */

const http = require("http")

const BASE = process.env.QA_BASE_URL || "http://localhost"
const ADMIN = { u: process.env.QA_ADMIN_USER, p: process.env.QA_ADMIN_PASSWORD }
const USER = { u: process.env.QA_USER_USER, p: process.env.QA_USER_PASSWORD }

const RESTAURANTES = 5
const CATEGORIAS = ["pizzas", "pollo", "ensaladas", "postres", "bebidas"]
const BASES = ["pizza", "pollo", "ensalada", "postre", "bebida", "pasta", "sopa", "taco"]

function peticion(metodo, ruta, { token, body } = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(ruta, BASE)
        const cuerpo = body ? JSON.stringify(body) : null
        const req = http.request({
            hostname: url.hostname,
            port: url.port || 80,
            path: url.pathname + url.search,
            method: metodo,
            headers: {
                ...(cuerpo ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(cuerpo) } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
        }, res => {
            let datos = ""
            res.on("data", c => datos += c)
            res.on("end", () => {
                let parseado = datos
                try { parseado = JSON.parse(datos) } catch { /* no JSON */ }
                resolve({ status: res.statusCode, body: parseado })
            })
        })
        req.on("error", reject)
        req.setTimeout(30000, () => req.destroy(new Error("timeout")))
        if (cuerpo) req.write(cuerpo)
        req.end()
    })
}

async function registrar(usuario, clave, rol) {
    const r = await peticion("POST", "/api/auth/register", {
        body: { username: usuario, email: `${usuario}@qa.local`, password: clave, role: rol }
    })
    if (r.status === 201) return `creado (${rol})`
    if (r.status === 409) return "ya existia"
    return `status ${r.status}: ${JSON.stringify(r.body).slice(0, 160)}`
}

async function main() {
    if (!ADMIN.u || !ADMIN.p || !USER.u || !USER.p) {
        console.error("Faltan credenciales sinteticas. Ver qa/.env.example.")
        process.exit(1)
    }

    console.log(`== Usuarios sinteticos (${BASE}) ==`)
    console.log(`  ${ADMIN.u}: ${await registrar(ADMIN.u, ADMIN.p, "admin")}`)
    console.log(`  ${USER.u}: ${await registrar(USER.u, USER.p, "user")}`)

    const login = await peticion("POST", "/api/auth/login", { body: { username: ADMIN.u, password: ADMIN.p } })
    const token = login.body && login.body.access_token
    if (!token) {
        console.error(`Login fallido (${login.status}): ${JSON.stringify(login.body).slice(0, 300)}`)
        process.exit(1)
    }
    console.log("  login admin: OK")

    let menus = 0
    let productos = 0

    console.log("== Catalogo sintetico ==")
    for (let r = 1; r <= RESTAURANTES; r++) {
        const creacion = await peticion("POST", "/api/restaurants", {
            token,
            body: {
                name: `Restaurante sintetico QA ${r}`,
                description: `Datos sinteticos de auditoria, local ${r}`,
                address: `Direccion sintetica ${r}00`
            }
        })
        if (creacion.status !== 201) {
            console.error(`  restaurante ${r}: status ${creacion.status} ${JSON.stringify(creacion.body).slice(0, 200)}`)
            continue
        }
        const restauranteId = creacion.body.id || creacion.body._id

        for (const categoria of CATEGORIAS) {
            const menu = await peticion("POST", "/api/menus", {
                token,
                body: { restaurantId: String(restauranteId), name: categoria, description: `Menu de ${categoria}` }
            })
            if (menu.status !== 201) {
                console.error(`  menu ${categoria}: status ${menu.status} ${JSON.stringify(menu.body).slice(0, 200)}`)
                continue
            }
            menus++
            const menuId = menu.body.id || menu.body._id || (menu.body.menu && menu.body.menu._id)

            for (let p = 1; p <= 4; p++) {
                const base = BASES[(p + menus) % BASES.length]
                const producto = await peticion("POST", "/api/products", {
                    token,
                    body: {
                        menuId: String(menuId),
                        name: `${base} sintetico ${r}-${menus}-${p}`,
                        description: `Producto sintetico de auditoria (${categoria})`,
                        price: 1000 + p * 250,
                        isAvailable: true
                    }
                })
                if (producto.status === 201) productos++
            }
        }
        console.log(`  restaurante ${r}: OK`)
    }

    console.log(`== Totales: ${RESTAURANTES} restaurantes, ${menus} menus, ${productos} productos ==`)

    const reindex = await peticion("POST", "/search/reindex")
    console.log(`== Reindexacion: status ${reindex.status} ${JSON.stringify(reindex.body).slice(0, 200)} ==`)

    const prueba = await peticion("GET", "/search/products?q=pizza")
    console.log(`== Verificacion de busqueda "pizza": status ${prueba.status}, ${Array.isArray(prueba.body) ? prueba.body.length : "?"} resultados ==`)
}

main().catch(e => { console.error(e); process.exit(1) })
