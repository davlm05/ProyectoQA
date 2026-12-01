/**
 * @fileoverview Helper compartido de las pruebas de auditoria del SUT Restaurante E2.
 */

const path = require("path")
const http = require("http")

const API_SRC = path.resolve(__dirname, "../../proyecto/microservices/api/src")
const SEARCH_SRC = path.resolve(__dirname, "../../proyecto/microservices/search/src")

const SUT = {
    apiSrc: API_SRC,
    searchSrc: SEARCH_SRC,
    dbConfig: path.join(API_SRC, "config", "database.js"),
    daoFactory: path.join(API_SRC, "dao", "DAOFactory.js"),
    reservationService: path.join(API_SRC, "services", "reservationService.js"),
    orderService: path.join(API_SRC, "services", "orderService.js"),
    reservationsController: path.join(API_SRC, "controllers", "reservationsController.js"),
    ordersController: path.join(API_SRC, "controllers", "ordersController.js"),
    attachUser: path.join(API_SRC, "middlewares", "attachUser.js"),
    userService: path.join(API_SRC, "services", "userService.js"),
    errors: path.join(API_SRC, "errors", "index.js"),
    cacheMiddleware: path.join(API_SRC, "middlewares", "cache.js"),
    redisConfig: path.join(API_SRC, "config", "redis.js"),
    restaurantsRoutes: path.join(API_SRC, "routes", "restaurantsRoutes.js"),
    productsRoutes: path.join(API_SRC, "routes", "productsRoutes.js"),
    menusRoutes: path.join(API_SRC, "routes", "menusRoutes.js"),
    dao: (motor, archivo) => path.join(API_SRC, "dao", motor, archivo)
}

function crearPoolFalso(filasPorConsulta = []) {
    const consultas = []
    let i = 0
    const pool = {
        query: jest.fn(async (texto, valores) => {
            consultas.push({ texto, valores })
            const filas = filasPorConsulta[i] !== undefined ? filasPorConsulta[i] : []
            i++
            return { rows: filas, rowCount: filas.length }
        })
    }
    pool.connect = jest.fn(async () => ({
        query: pool.query,
        release: jest.fn()
    }))
    return { pool, consultas }
}

function crearColeccionFalsa(respuestas = {}) {
    const llamadas = { insertOne: [], findOne: [], findOneAndUpdate: [], updateOne: [], deleteOne: [], aggregate: [] }
    return {
        llamadas,
        coleccion: {
            insertOne: jest.fn(async (doc) => {
                llamadas.insertOne.push(doc)
                return { insertedId: respuestas.insertedId || "id-sintetico" }
            }),
            findOne: jest.fn(async (filtro, opciones) => {
                llamadas.findOne.push({ filtro, opciones })
                return respuestas.findOne !== undefined ? respuestas.findOne : null
            }),
            findOneAndUpdate: jest.fn(async (filtro, cambio, opciones) => {
                llamadas.findOneAndUpdate.push({ filtro, cambio, opciones })
                return respuestas.findOneAndUpdate !== undefined ? respuestas.findOneAndUpdate : null
            }),
            updateOne: jest.fn(async (filtro, cambio) => {
                llamadas.updateOne.push({ filtro, cambio })
                return respuestas.updateOne || { matchedCount: 1, modifiedCount: 1 }
            }),
            deleteOne: jest.fn(async (filtro) => {
                llamadas.deleteOne.push(filtro)
                return { deletedCount: 1 }
            }),
            find: jest.fn(() => ({ sort: () => ({ toArray: async () => respuestas.find || [] }) })),
            aggregate: jest.fn((etapas) => {
                llamadas.aggregate.push(etapas)
                return { toArray: async () => respuestas.aggregate || [] }
            })
        }
    }
}

function crearRes() {
    return {
        statusCode: 200,
        body: null,
        status(c) { this.statusCode = c; return this },
        json(b) { this.body = b; return this }
    }
}


const BASE = process.env.QA_BASE_URL || "http://localhost"

function peticion(metodo, ruta, { token, body } = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(ruta, BASE)
        const cuerpo = body !== undefined ? JSON.stringify(body) : null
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
                resolve({ status: res.statusCode, body: parseado, headers: res.headers })
            })
        })
        req.on("error", reject)
        req.setTimeout(30000, () => req.destroy(new Error("timeout")))
        if (cuerpo) req.write(cuerpo)
        req.end()
    })
}

async function iniciarSesion(usuario, clave) {
    const r = await peticion("POST", "/api/auth/login", { body: { username: usuario, password: clave } })
    if (r.status !== 200 || !r.body || !r.body.access_token) {
        throw new Error(`login fallido para ${usuario}: status ${r.status}`)
    }
    return r.body.access_token
}

function idDe(recurso) {
    if (!recurso) return undefined
    return recurso.id !== undefined ? recurso.id : recurso._id
}

function motor() {
    return process.env.QA_DB_TYPE || "mongo"
}

/**
 * @param {Object} [opts]
 * @param {string|null} [opts.getReturns=null]
 * @param {string[]} [opts.keysReturns=[]]
 */
function createFakeRedis({ getReturns = null, keysReturns = [] } = {}) {
  const calls = { get: [], setEx: [], keys: [], del: [] };

  const client = {
    isOpen: true,
    get: jest.fn(async (key) => {
      calls.get.push(key);
      return getReturns;
    }),
    setEx: jest.fn(async (key, ttl, value) => {
      calls.setEx.push({ key, ttl, value });
      return "OK";
    }),
    keys: jest.fn(async (pattern) => {
      calls.keys.push(pattern);
      return keysReturns;
    }),
    del: jest.fn(async (keys) => {
      calls.del.push(keys);
      return Array.isArray(keys) ? keys.length : 1;
    }),
    on: jest.fn(),
  };

  return { client, calls, connectRedis: jest.fn(async () => {}) };
}

/**
 * @param {Object} [over]
 */
function createMockReq(over = {}) {
  return { method: "GET", originalUrl: "/restaurants", headers: {}, ...over };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    sent: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.sent = body;
      return this;
    },
  };
  res.json = jest.fn(res.json.bind(res));
  return res;
}


module.exports = {
    SUT,
    crearPoolFalso,
    crearColeccionFalsa,
    crearRes,
    peticion,
    iniciarSesion,
    idDe,
    motor,
    createFakeRedis,
    createMockReq,
    createMockRes
}
