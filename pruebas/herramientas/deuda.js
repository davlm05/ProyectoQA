/**
 * @fileoverview Estimacion de deuda tecnica del SUT (metrica M-04, segunda parte).
 */

const fs = require("fs")
const path = require("path")

const EVIDENCIA = path.resolve(__dirname, "../..", "evidencia", "estatico")
const eslint = JSON.parse(fs.readFileSync(path.join(EVIDENCIA, "eslint.json"), "utf8"))
const jscpd = JSON.parse(fs.readFileSync(path.join(EVIDENCIA, "duplicacion-jscpd", "jscpd-report.json"), "utf8"))

const COSTOS = {
    "no-case-declarations": 10,
    "no-unused-vars": 5,
    "sonarjs/no-unused-vars": 5,
    "sonarjs/no-dead-store": 5,
    "sonarjs/x-powered-by": 15,
    "sonarjs/cors": 20,
    "sonarjs/no-clear-text-protocols": 20,
    "sonarjs/no-nested-conditional": 15,
    complexity: 60,
    "max-lines-per-function": 60,
    "max-depth": 30
}

const SONAR = {
    api: { ncloc: 2461, funciones: 237, sqaleIndexMin: 0, sqaleDebtRatio: 0.0, bugs: 11, vulnerabilidades: 2, smells: 0, duplicacion: 0.0 },
    search: { ncloc: 308, funciones: 27, sqaleIndexMin: 2, sqaleDebtRatio: 0.0, bugs: 1, vulnerabilidades: 3, smells: 1, duplicacion: 0.0 },
    reglasRelevantes: [
        { regla: "javascript:S6544", n: 10, costoMin: 15, descripcion: "metodo que devuelve una promesa donde la interfaz declara retorno sincronico (los 10 metodos de los DAO de reservaciones)" },
        { regla: "javascript:S9383", n: 2, costoMin: 20, descripcion: "promesa sin await ni catch en el arranque de los dos servicios" }
    ]
}

const COSTOS_CLONES = { compartidoEntreServicios: 120, mismoArchivo: 45, otros: 30 }

const SERVICIOS = ["api", "search"]

const todos = []
for (const [modulo, datos] of Object.entries(eslint.modulos)) {
    datos.detalle.forEach(h => todos.push({ ...h, modulo }))
}
const clave = h => `${h.archivo}:${h.linea}:${String(h.regla).replace(/^sonarjs\//, "")}`
const vistos = new Set()
const unicos = todos.filter(h => (vistos.has(clave(h)) ? false : vistos.add(clave(h))))

const esParametroDeInterfaz = h => /dao\/interfaces\/I[A-Za-z]+DAO\.js$/.test(h.archivo) && /unused-vars/.test(h.regla)
const excluidos = unicos.filter(esParametroDeInterfaz)
const accionables = unicos.filter(h => !esParametroDeInterfaz(h))

const porRegla = {}
accionables.forEach(h => { porRegla[h.regla] = (porRegla[h.regla] || 0) + 1 })

let remediacionEslint = 0
const detalleCostos = []
for (const [regla, n] of Object.entries(porRegla).sort((a, b) => b[1] - a[1])) {
    const costo = (COSTOS[regla] !== undefined ? COSTOS[regla] : 15) * n
    remediacionEslint += costo
    detalleCostos.push({ origen: "ESLint", regla, hallazgos: n, costoMin: costo })
}

let remediacionSonar = 0
for (const r of SONAR.reglasRelevantes) {
    const costo = r.n * r.costoMin
    remediacionSonar += costo
    detalleCostos.push({ origen: "SonarQube", regla: r.regla, hallazgos: r.n, costoMin: costo, descripcion: r.descripcion })
}
const corta = ruta => {
    const normal = String(ruta).replace(/\\/g, "/")
    const i = normal.indexOf("/microservices/")
    return i === -1 ? normal : normal.slice(i + "/microservices/".length)
}

const clones = (jscpd.duplicates || []).map(c => {
    const a = corta(c.firstFile.name)
    const b = corta(c.secondFile.name)
    const servicioDe = ruta => (ruta.startsWith("search/") ? "search" : "api")
    const tipo = a === b ? "mismoArchivo" : servicioDe(a) !== servicioDe(b) ? "compartidoEntreServicios" : "otros"
    return { a, b, lineas: c.lines, tokens: c.tokens, tipo, costoMin: COSTOS_CLONES[tipo] }
})
const remediacionClones = clones.reduce((s, c) => s + c.costoMin, 0)
clones.forEach(c => detalleCostos.push({ origen: "jscpd", regla: `clon ${c.tipo}`, hallazgos: 1, costoMin: c.costoMin }))

const ncloc = SERVICIOS.reduce((s, k) => s + SONAR[k].ncloc, 0)
const costoDesarrolloMin = ncloc * 0.06 * 8 * 60   // 0,06 dias por linea, jornada de 8 horas
const remediacionMin = remediacionEslint + remediacionSonar + remediacionClones
const razon = Number(((remediacionMin / costoDesarrolloMin) * 100).toFixed(2))

const resumen = {
    fecha: new Date().toISOString(),
    lineasDeCodigo: ncloc,
    funciones: SERVICIOS.reduce((s, k) => s + SONAR[k].funciones, 0),
    funcionesSobreComplejidad10: eslint.total.funcionesSobreUmbral,
    porcentajeFuncionesSobreComplejidad10: eslint.total.porcentajeSobreUmbral,
    duplicacionJscpd: Number(((jscpd.statistics.total.duplicatedLines / jscpd.statistics.total.lines) * 100).toFixed(2)),
    duplicacionSonar: 0.0,
    hallazgosEslintUnicos: unicos.length,
    hallazgosEslintAccionables: accionables.length,
    hallazgosEslintExcluidos: excluidos.length,
    remediacionMin,
    remediacionHoras: Number((remediacionMin / 60).toFixed(2)),
    costoDesarrolloHoras: Number((costoDesarrolloMin / 60).toFixed(1)),
    razonDeudaPropia: razon,
    razonDeudaSonar: 0.0,
    umbral: { total: 5, parcial: 10 },
    clasificacion: razon <= 5 ? "Total" : razon <= 10 ? "Parcial" : "Rechazo",
    detalleCostos,
    clones
}

const lineas = []
lineas.push("== Deuda tecnica del SUT (metrica M-04) ==")
lineas.push(`Lineas de codigo analizadas (SonarQube, ncloc): ${resumen.lineasDeCodigo}`)
lineas.push(`Funciones: ${resumen.funciones} | con complejidad ciclomatica > 10: ${resumen.funcionesSobreComplejidad10} (${resumen.porcentajeFuncionesSobreComplejidad10} %)`)
lineas.push(`Duplicacion: ${resumen.duplicacionJscpd} % (jscpd, 50 tokens) | ${resumen.duplicacionSonar} % (SonarQube, 100 tokens)`)
lineas.push(`Hallazgos unicos de ESLint: ${resumen.hallazgosEslintUnicos}; accionables ${resumen.hallazgosEslintAccionables}; excluidos por calibracion ${resumen.hallazgosEslintExcluidos} (parametros de metodos abstractos de las interfaces DAO)`)
lineas.push("")
lineas.push(`Razon de deuda tecnica informada por SonarQube: ${resumen.razonDeudaSonar} % (sqale_index 0 min en api y 2 min en search)`)
lineas.push(`Razon de deuda tecnica estimada con costos declarados: ${resumen.razonDeudaPropia} %`)
lineas.push(`  remediacion estimada: ${resumen.remediacionMin} min (${resumen.remediacionHoras} h)`)
lineas.push(`  costo de desarrollo: ${resumen.lineasDeCodigo} lineas x 0,06 dias = ${resumen.costoDesarrolloHoras} h`)
lineas.push(`  clasificacion frente al umbral de M-04 (total <= 5 %, parcial <= 10 %): ${resumen.clasificacion}`)
lineas.push("")
lineas.push("Composicion de la remediacion estimada:")
detalleCostos.sort((a, b) => b.costoMin - a.costoMin).forEach(d => {
    lineas.push(`  ${String(d.costoMin).padStart(4)} min  ${d.origen.padEnd(10)} ${d.regla} (${d.hallazgos})`)
})
lineas.push("")
lineas.push("Clones detectados:")
clones.forEach(c => lineas.push(`  ${c.lineas} lineas / ${c.tokens} tokens  ${c.a} <-> ${c.b}  [${c.tipo}]`))

fs.writeFileSync(path.join(EVIDENCIA, "deuda-tecnica.json"), JSON.stringify(resumen, null, 1), "utf8")
fs.writeFileSync(path.join(EVIDENCIA, "deuda-tecnica.txt"), lineas.join("\n"), "utf8")
console.log(lineas.join("\n"))
