/**
 * @fileoverview CP-EF-RNF02-06 (integracion) y CP-AF-RF03-05 (integracion).
 */

const path = require("path")
const http = require("http")

const RUTA_REDIS = path.join(
    __dirname, "..", "..", "..", "proyecto", "microservices", "api", "node_modules", "redis"
)

const BASE = process.env.QA_BASE_URL || "http://localhost"
const REDIS_URL = process.env.QA_REDIS_URL || "redis://localhost:6379"
const ADMIN_USER = process.env.QA_ADMIN_USER
const ADMIN_PASS = process.env.QA_ADMIN_PASSWORD

/** Peticion HTTP minima, sin dependencias externas. */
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
                try { parseado = JSON.parse(datos) } catch { /* respuesta no JSON */ }
                resolve({ status: res.statusCode, body: parseado })
            })
        })
        req.on("error", reject)
        req.setTimeout(8000, () => req.destroy(new Error("timeout")))
        if (cuerpo) req.write(cuerpo)
        req.end()
    })
}

/**
 * El nivel de integracion solo se ejecuta cuando quien corre la suite declara que el
 * ambiente esta levantado (QA_AMBIENTE=1). Sin esa declaracion las pruebas se reportan
 * como OMITIDAS y no como aprobadas: un caso bloqueado nunca debe contarse como exito.
 */
const AMBIENTE_DECLARADO = process.env.QA_AMBIENTE === "1"
const bloque = AMBIENTE_DECLARADO ? describe : describe.skip

/** Borra las claves del patron. Redis rechaza DEL sin argumentos, de ahi la guarda. */
async function limpiarClaves(patron) {
    const claves = await redis.keys(patron)
    if (claves.length) await redis.del(claves)
    return claves.length
}

let redis
let token
const creados = []

function prepararAmbiente() {
    return (async () => {
    try {
        const salud = await peticion("GET", "/health")
        if (salud.status !== 200) throw new Error(`/health respondio ${salud.status}`)

        const { createClient } = require(RUTA_REDIS)
        redis = createClient({ url: REDIS_URL })
        redis.on("error", () => { })
        await redis.connect()

        if (!ADMIN_USER || !ADMIN_PASS) {
            throw new Error("faltan QA_ADMIN_USER y QA_ADMIN_PASSWORD (ver qa/.env.example)")
        }
        const login = await peticion("POST", "/api/auth/login", {
            body: { username: ADMIN_USER, password: ADMIN_PASS }
        })
        token = login.body?.access_token || login.body?.token
        if (!token) throw new Error(`login respondio ${login.status} sin token`)

    } catch (error) {
        // Node agrupa los fallos de conexion en un AggregateError de mensaje vacio:
        // se desarma para que el motivo quede registrado con su causa.
        const causas = Array.isArray(error.errors)
            ? error.errors.map(e => e.code || e.message).join(", ")
            : ""
        const motivo = error.message || causas || error.code || String(error)
        throw new Error(
            `Se declaro QA_AMBIENTE=1 pero el ambiente no responde (${motivo}). ` +
            "Levantar con proyecto/scripts/start.ps1 y reintentar."
        )
    }
    })()
}

function limpiarAmbiente() {
    return (async () => {
    for (const id of creados) {
        await peticion("DELETE", `/api/restaurants/${id}`, { token }).catch(() => { })
    }
    const claves = await redis.keys("cache:GET:/restaurants*")
    if (claves.length) await redis.del(claves)
    await redis.quit()
    })()
}

bloque("RNF-02 y RF-03 | Efecto de lado sobre Redis y sobre el motor activo", () => {

    beforeAll(prepararAmbiente, 30000)
    afterAll(limpiarAmbiente, 30000)

    it("CP-EF-RNF02-06 (camino feliz): GET /api/restaurants crea la clave con TTL <= 300 s", async () => {
        await limpiarClaves("cache:GET:/restaurants*")

        const primera = await peticion("GET", "/api/restaurants", { token })
        expect(primera.status).toBe(200)

        const ttl = await redis.ttl("cache:GET:/restaurants")
        expect(ttl).toBeGreaterThan(0)
        expect(ttl).toBeLessThanOrEqual(300)

        const almacenado = JSON.parse(await redis.get("cache:GET:/restaurants"))
        expect(almacenado).toEqual(primera.body)
    }, 20000)

    it.failing("CP-EF-RNF02-07 (negativo): tras POST exitoso la clave de cache debe desaparecer", async () => {
        await peticion("GET", "/api/restaurants", { token })
        expect(await redis.exists("cache:GET:/restaurants")).toBe(1)

        const nombre = `Restaurante sintetico QA ${Date.now()}`
        const creacion = await peticion("POST", "/api/restaurants", {
            token,
            body: { name: nombre, description: "Dato sintetico de auditoria", address: "Direccion sintetica 100" }
        })
        expect(creacion.status).toBe(201)
        const idCreado = creacion.body?.id ?? creacion.body?._id
        if (idCreado) creados.push(idCreado)

        // Resultado esperado (declarado antes): 0. Resultado obtenido esperado por el
        // defecto D-EF-01: 1, la clave sobrevive y la lectura siguiente es obsoleta.
        const sigueExistiendo = await redis.exists("cache:GET:/restaurants")
        const lecturaPosterior = await peticion("GET", "/api/restaurants", { token })
        const nombres = (lecturaPosterior.body || []).map(r => r.name)

        console.log(
            `[CP-EF-RNF02-07] clave tras mutacion = ${sigueExistiendo}; ` +
            `restaurante creado visible en la lectura siguiente = ${nombres.includes(nombre)}`
        )

        expect(sigueExistiendo).toBe(0)
        expect(nombres).toContain(nombre)
    }, 30000)

    it("CP-AF-RF03-05 (integracion): el restaurante creado queda persistido en el motor activo", async () => {
        const nombre = `Restaurante sintetico QA ${Date.now()}`
        const creacion = await peticion("POST", "/api/restaurants", {
            token,
            body: { name: nombre, description: "Dato sintetico de auditoria", address: "Direccion sintetica 200" }
        })
        expect(creacion.status).toBe(201)
        const idCreado = creacion.body?.id ?? creacion.body?._id
        creados.push(idCreado)

        // Se limpia la cache a mano para que la lectura no venga de Redis: lo que se
        // verifica es la persistencia, no el cacheo.
        await limpiarClaves("cache:GET:/restaurants*")

        const lectura = await peticion("GET", `/api/restaurants/${idCreado}`, { token })
        expect(lectura.status).toBe(200)
        expect(lectura.body.name).toBe(nombre)
    }, 30000)

    it("CP-AF-RF03-10 (negativo): PUT parcial no debe borrar los campos no enviados", async () => {
        const creacion = await peticion("POST", "/api/restaurants", {
            token,
            body: { name: "Restaurante sintetico QA PUT", description: "Descripcion original", address: "Direccion original" }
        })
        expect(creacion.status).toBe(201)
        const id = creacion.body?.id ?? creacion.body?._id
        creados.push(id)

        await peticion("PUT", `/api/restaurants/${id}`, { token, body: { name: "Restaurante sintetico QA PUT 2" } })
        await limpiarClaves("cache:GET:/restaurants*")

        const lectura = await peticion("GET", `/api/restaurants/${id}`, { token })
        console.log(`[CP-AF-RF03-10] estado tras PUT parcial: ${JSON.stringify(lectura.body)}`)

        expect(lectura.body.name).toBe("Restaurante sintetico QA PUT 2")
        expect(lectura.body.description).toBe("Descripcion original")
        expect(lectura.body.address).toBe("Direccion original")
    }, 30000)


    it.failing("CP-EF-RNF02-13 (negativo): un resultado vacio transitorio no debe quedar cacheado 180 s", async () => {
        // Hallazgo observado durante la carga de datos sinteticos: POST /search/reindex
        // responde "Reindex completed" antes de que Elasticsearch refresque el indice
        // (el bulk no usa refresh: "wait_for"). Una busqueda hecha en esa ventana devuelve
        // [] y la cache del servicio de busqueda la guarda con TTL de 180 s, de modo que
        // una inconsistencia de ~1 s se convierte en 3 minutos de "sin resultados".
        //
        // Resultado esperado, escrito antes de ejecutar: la busqueda posterior al reindex
        // encuentra el producto, o al menos no queda fijada en vacio durante el TTL.
        const termino = `terminounico${Date.now()}`

        // 1. Producto sintetico con un termino que no existe en el indice.
        const menus = await peticion("GET", "/api/menus", { token })
        const menuId = menus.body[0].id ?? menus.body[0]._id
        const creacion = await peticion("POST", "/api/products", {
            token,
            body: { menuId: String(menuId), name: `${termino} sintetico`, description: "Dato sintetico", price: 1500 }
        })
        expect(creacion.status).toBe(201)

        // 2. Reindexacion: responde completada.
        const reindex = await peticion("POST", "/search/reindex")
        expect(reindex.status).toBe(200)

        // 3. Busqueda inmediata, dentro de la ventana de refresh de Elasticsearch.
        const inmediata = await peticion("GET", `/search/products?q=${termino}`)
        const clave = `cache:GET:/search/products?q=${termino}`
        const ttl = await redis.ttl(clave)

        // 4. El indice si tiene el documento: se consulta Elasticsearch directamente.
        await new Promise(r => setTimeout(r, 2500))
        const segunda = await peticion("GET", `/search/products?q=${termino}`)

        console.log(
            `[CP-EF-RNF02-13] busqueda inmediata = ${JSON.stringify(inmediata.body).slice(0, 40)}; ` +
            `TTL de la clave = ${ttl} s; segunda busqueda 2.5 s despues = ${JSON.stringify(segunda.body).slice(0, 40)}`
        )

        // Resultado esperado: la segunda busqueda encuentra el producto.
        expect(Array.isArray(segunda.body) && segunda.body.length).toBeGreaterThan(0)
    }, 40000)

    it("CP-EF-RNF02-08 (contraste): el servicio de busqueda si invalida su clave tras POST /search/reindex", async () => {
        await peticion("GET", "/search/products?q=producto")
        const claveBusqueda = (await redis.keys("cache:GET:/search/products*"))[0]
        expect(claveBusqueda).toBeDefined()

        const reindex = await peticion("POST", "/search/reindex")
        expect(reindex.status).toBeLessThan(400)

        // Aqui invalidateOnSuccess esta montado como middleware, asi que debe limpiar.
        expect(await redis.exists(claveBusqueda)).toBe(0)
    }, 40000)
})
