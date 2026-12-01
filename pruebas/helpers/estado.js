/**
 * @fileoverview Acceso directo a la base de datos activa para las pruebas de integracion.
 */

const { execFileSync } = require("child_process")
const path = require("path")
const fs = require("fs")

const RUTA_ENV = path.resolve(__dirname, "../../proyecto/.env")

function variablesDelSut() {
    const texto = fs.readFileSync(RUTA_ENV, "utf8")
    const valores = {}
    for (const linea of texto.split(/\r?\n/)) {
        const m = /^([A-Z_]+)=(.*)$/.exec(linea.trim())
        if (m) valores[m[1]] = m[2]
    }
    return valores
}

const ENV = variablesDelSut()
const MOTOR = process.env.QA_DB_TYPE || ENV.DB_TYPE || "mongo"
const BD_MONGO = ENV.MONGO_DB_NAME || "restaurant"
const BD_PG = ENV.DB_NAME || "restaurant"
const USUARIO_PG = ENV.DB_USER || "admin"
const CONTENEDOR_MONGO = process.env.QA_MONGO_CONTAINER || "mongo-router"
const CONTENEDOR_PG = process.env.QA_PG_CONTAINER || "restaurant-db"

function mongo(expresion) {
    const salida = execFileSync("docker", [
        "exec", CONTENEDOR_MONGO, "mongosh", "--quiet", "--eval",
        `const db = db.getSiblingDB("${BD_MONGO}"); print(EJSON.stringify(${expresion}))`
    ], { encoding: "utf8", timeout: 25000 })
    const texto = salida.trim()
    if (!texto || texto === "null" || texto === "undefined") return null
    return JSON.parse(texto)
}

function pg(consulta) {
    const salida = execFileSync("docker", [
        "exec", CONTENEDOR_PG, "psql", "-U", USUARIO_PG, "-d", BD_PG, "-t", "-A", "-c",
        `SELECT COALESCE(json_agg(t), '[]'::json)::text FROM (${consulta}) t`
    ], { encoding: "utf8", timeout: 25000 })
    return JSON.parse(salida.trim() || "[]")
}

function aTexto(valor) {
    if (valor === null || valor === undefined) return valor
    if (typeof valor === "object" && valor.$oid) return valor.$oid
    if (typeof valor === "object" && valor.$date) return valor.$date
    return String(valor)
}

function leerReservacion(id) {
    if (MOTOR === "mongo") {
        const doc = mongo(`db.reservations.findOne({ _id: ObjectId("${id}") })`)
        if (!doc) return null
        return { ...doc, _id: aTexto(doc._id), user_id: aTexto(doc.user_id), restaurant_id: aTexto(doc.restaurant_id) }
    }
    const filas = pg(`SELECT * FROM reservations WHERE id = ${Number(id) || 0}`)
    return filas[0] || null
}

function leerPedido(id) {
    if (MOTOR === "mongo") {
        const doc = mongo(`db.orders.findOne({ _id: ObjectId("${id}") })`)
        if (!doc) return null
        return { ...doc, _id: aTexto(doc._id), user_id: aTexto(doc.user_id), total: Number(doc.total) }
    }
    const filas = pg(`SELECT * FROM orders WHERE id = ${Number(id) || 0}`)
    if (!filas[0]) return null
    const items = pg(`SELECT * FROM order_items WHERE order_id = ${Number(id) || 0}`)
    return { ...filas[0], items }
}

function contarPedidos() {
    if (MOTOR === "mongo") return Number(mongo("db.orders.countDocuments()"))
    return Number(pg("SELECT count(*)::int AS n FROM orders")[0].n)
}

function leerUsuario(nombre) {
    if (MOTOR === "mongo") {
        const doc = mongo(`db.users.findOne({ name: "${nombre}" })`)
        return doc ? { ...doc, _id: aTexto(doc._id) } : null
    }
    const filas = pg(`SELECT * FROM users WHERE name = '${nombre}'`)
    return filas[0] || null
}

function idUsuario(usuario) {
    if (!usuario) return undefined
    return usuario.id !== undefined ? usuario.id : usuario._id
}

function coleccionesParticionadas() {
    if (MOTOR !== "mongo") return []
    const salida = execFileSync("docker", [
        "exec", CONTENEDOR_MONGO, "mongosh", "--quiet", "--eval",
        'print(JSON.stringify(db.getSiblingDB("config").collections.find({ dropped: { $ne: true } }).toArray().map(c => c._id)))'
    ], { encoding: "utf8", timeout: 25000 })
    const todas = JSON.parse(salida.trim() || "[]")
    return todas.filter(nombre => nombre.startsWith(`${BD_MONGO}.`))
}

async function cerrar() {}

module.exports = {
    MOTOR,
    leerReservacion,
    leerPedido,
    contarPedidos,
    leerUsuario,
    idUsuario,
    coleccionesParticionadas,
    cerrar
}
