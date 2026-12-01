/**
 * @fileoverview Comparacion de la bateria de equivalencia entre motores (metrica M-05).
 */

const fs = require("fs")
const path = require("path")

const EVIDENCIA = path.resolve(__dirname, "../..", "evidencia", "equivalencia-motores")
const mongo = JSON.parse(fs.readFileSync(path.join(EVIDENCIA, "operaciones-mongo.json"), "utf8"))
const postgres = JSON.parse(fs.readFileSync(path.join(EVIDENCIA, "operaciones-postgres.json"), "utf8"))

function mismoContrato(a, b) {
    if (a === null || b === null) return a === b
    if (typeof a !== "object" || typeof b !== "object") return a === b
    const clavesA = Object.keys(a).sort()
    const clavesB = Object.keys(b).sort()
    if (clavesA.join(",") !== clavesB.join(",")) return false
    return clavesA.every(k => a[k] === b[k])
}

function diferenciaDeContrato(a, b) {
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
        return `contrato ${JSON.stringify(a)} vs ${JSON.stringify(b)}`
    }
    const soloMongo = Object.keys(a).filter(k => !(k in b))
    const soloPg = Object.keys(b).filter(k => !(k in a))
    const tipos = Object.keys(a).filter(k => k in b && a[k] !== b[k]).map(k => `${k}: ${a[k]} vs ${b[k]}`)
    const partes = []
    if (soloMongo.length) partes.push(`solo en mongo: ${soloMongo.join(", ")}`)
    if (soloPg.length) partes.push(`solo en postgres: ${soloPg.join(", ")}`)
    if (tipos.length) partes.push(`tipos distintos: ${tipos.join("; ")}`)
    return partes.join(" | ") || "sin diferencias"
}

const filas = []
for (const opMongo of mongo.registro) {
    const opPg = postgres.registro.find(o => o.id === opMongo.id)
    if (!opPg) continue
    const estadoIgual = opMongo.status === opPg.status
    const contratoIgual = mismoContrato(opMongo.contrato, opPg.contrato)
    filas.push({
        id: opMongo.id,
        descripcion: opMongo.descripcion,
        statusMongo: opMongo.status,
        statusPostgres: opPg.status,
        estadoEquivalente: estadoIgual,
        contratoEquivalente: contratoIgual,
        diferencia: estadoIgual ? (contratoIgual ? "" : diferenciaDeContrato(opMongo.contrato, opPg.contrato)) : `estado ${opMongo.status} vs ${opPg.status}`
    })
}

const total = filas.length
const porEstado = filas.filter(f => f.estadoEquivalente).length
const estrictas = filas.filter(f => f.estadoEquivalente && f.contratoEquivalente).length
const pct = n => Number(((n / total) * 100).toFixed(2))

const resumen = {
    fecha: new Date().toISOString(),
    operaciones: total,
    equivalentesPorEstado: porEstado,
    porcentajePorEstado: pct(porEstado),
    equivalentesEstrictas: estrictas,
    porcentajeEstricto: pct(estrictas),
    umbral: { total: 100, parcialDesde: 90, rechazoBajo: 90 },
    clasificacionPorEstado: pct(porEstado) === 100 ? "Total" : pct(porEstado) >= 90 ? "Parcial" : "Rechazo",
    clasificacionEstricta: pct(estrictas) === 100 ? "Total" : pct(estrictas) >= 90 ? "Parcial" : "Rechazo",
    filas
}

const lineas = []
lineas.push("== Equivalencia funcional entre motores (RNF-05, metrica M-05) ==")
lineas.push(`Operaciones ejecutadas en ambos motores: ${total}`)
lineas.push(`Equivalentes por codigo de estado: ${porEstado} (${resumen.porcentajePorEstado} %) -> ${resumen.clasificacionPorEstado}`)
lineas.push(`Equivalentes por estado y contrato: ${estrictas} (${resumen.porcentajeEstricto} %) -> ${resumen.clasificacionEstricta}`)
lineas.push("")
lineas.push("ID     | mongo | pg   | equiv. | diferencia")
for (const f of filas) {
    lineas.push([
        f.id,
        String(f.statusMongo).padStart(5),
        String(f.statusPostgres).padStart(4),
        (f.estadoEquivalente && f.contratoEquivalente ? "si" : "NO").padStart(6),
        f.diferencia
    ].join(" | "))
}
lineas.push("")
lineas.push("Detalle de las operaciones:")
filas.forEach(f => lineas.push(`  ${f.id}: ${f.descripcion}`))

fs.writeFileSync(path.join(EVIDENCIA, "comparacion.json"), JSON.stringify(resumen, null, 1), "utf8")
fs.writeFileSync(path.join(EVIDENCIA, "comparacion.txt"), lineas.join("\n"), "utf8")
console.log(lineas.join("\n"))
