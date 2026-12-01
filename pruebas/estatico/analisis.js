/**
 * @fileoverview Analisis estatico del SUT con ESLint, para la caracteristica Mantenibilidad
 * (ficha M-04) y la evaluacion de deuda tecnica.
 */

const fs = require("fs")
const path = require("path")
const { ESLint } = require("eslint")

const RAIZ = path.resolve(__dirname, "../..")
const SUT = path.resolve(RAIZ, "proyecto", "microservices")
const OBJETIVOS = [
    { nombre: "api", base: path.join(SUT, "api") },
    { nombre: "search", base: path.join(SUT, "search") }
]
const UMBRAL_COMPLEJIDAD = 10

const configuracion = require("./eslint.config.js")

async function distribucion(base) {
    const motor = new ESLint({
        cwd: base,
        overrideConfigFile: true,
        overrideConfig: [
            ...configuracion,
            { files: ["**/*.js"], rules: { complexity: ["warn", 0], "max-lines-per-function": "off", "max-depth": "off", "no-unused-vars": "off", "no-console": "off" } }
        ],
        ignore: false
    })
    const resultados = await motor.lintFiles(["src/**/*.js"])
    const funciones = []
    for (const r of resultados) {
        for (const m of r.messages) {
            if (m.ruleId !== "complexity") continue
            const valor = /complexity of (\d+)/.exec(m.message)
            if (!valor) continue
            funciones.push({
                archivo: path.relative(SUT, r.filePath).replace(/\\/g, "/"),
                linea: m.line,
                nombre: (/^(.*?) has a complexity/.exec(m.message) || [, "funcion"])[1],
                complejidad: Number(valor[1])
            })
        }
    }
    return funciones
}

async function perfil(base) {
    const motor = new ESLint({ cwd: base, overrideConfigFile: path.join(__dirname, "eslint.config.js"), ignore: false })
    const resultados = await motor.lintFiles(["src/**/*.js"])
    const hallazgos = []
    for (const r of resultados) {
        for (const m of r.messages) {
            hallazgos.push({
                archivo: path.relative(SUT, r.filePath).replace(/\\/g, "/"),
                linea: m.line,
                regla: m.ruleId,
                severidad: m.severity === 2 ? "error" : "advertencia",
                mensaje: m.message
            })
        }
    }
    return hallazgos
}

function agrupar(lista, clave) {
    return lista.reduce((acc, x) => {
        acc[x[clave]] = (acc[x[clave]] || 0) + 1
        return acc
    }, {})
}

async function main() {
    const resumen = { fecha: new Date().toISOString(), umbralComplejidad: UMBRAL_COMPLEJIDAD, modulos: {} }
    const lineas = []

    for (const objetivo of OBJETIVOS) {
        const funciones = await distribucion(objetivo.base)
        const hallazgos = await perfil(objetivo.base)
        const sobreUmbral = funciones.filter(f => f.complejidad > UMBRAL_COMPLEJIDAD)
        const complejidadTotal = funciones.reduce((s, f) => s + f.complejidad, 0)

        resumen.modulos[objetivo.nombre] = {
            funciones: funciones.length,
            funcionesSobreUmbral: sobreUmbral.length,
            porcentajeSobreUmbral: funciones.length ? Number(((sobreUmbral.length / funciones.length) * 100).toFixed(2)) : 0,
            complejidadTotal,
            complejidadPromedio: funciones.length ? Number((complejidadTotal / funciones.length).toFixed(2)) : 0,
            complejidadMaxima: funciones.reduce((m, f) => Math.max(m, f.complejidad), 0),
            peores: [...funciones].sort((a, b) => b.complejidad - a.complejidad).slice(0, 10),
            hallazgos: hallazgos.length,
            hallazgosPorRegla: agrupar(hallazgos, "regla"),
            detalle: hallazgos
        }

        const m = resumen.modulos[objetivo.nombre]
        lineas.push(`== Modulo ${objetivo.nombre} ==`)
        lineas.push(`Funciones analizadas: ${m.funciones}`)
        lineas.push(`Funciones con complejidad > ${UMBRAL_COMPLEJIDAD}: ${m.funcionesSobreUmbral} (${m.porcentajeSobreUmbral} %)`)
        lineas.push(`Complejidad ciclomatica total: ${m.complejidadTotal} | promedio ${m.complejidadPromedio} | maxima ${m.complejidadMaxima}`)
        lineas.push(`Hallazgos del perfil: ${m.hallazgos}`)
        Object.entries(m.hallazgosPorRegla).sort((a, b) => b[1] - a[1]).forEach(([regla, n]) => lineas.push(`  ${regla}: ${n}`))
        lineas.push("Funciones mas complejas:")
        m.peores.forEach(f => lineas.push(`  ${f.complejidad}  ${f.archivo}:${f.linea}  ${f.nombre}`))
        lineas.push("")
    }

    const funcionesTotales = Object.values(resumen.modulos).reduce((s, m) => s + m.funciones, 0)
    const sobreTotales = Object.values(resumen.modulos).reduce((s, m) => s + m.funcionesSobreUmbral, 0)
    resumen.total = {
        funciones: funcionesTotales,
        funcionesSobreUmbral: sobreTotales,
        porcentajeSobreUmbral: Number(((sobreTotales / funcionesTotales) * 100).toFixed(2)),
        hallazgos: Object.values(resumen.modulos).reduce((s, m) => s + m.hallazgos, 0)
    }
    lineas.push("== Total (los dos microservicios) ==")
    lineas.push(`Funciones: ${resumen.total.funciones}`)
    lineas.push(`Funciones con complejidad > ${UMBRAL_COMPLEJIDAD}: ${resumen.total.funcionesSobreUmbral} (${resumen.total.porcentajeSobreUmbral} %)`)
    lineas.push(`Hallazgos del perfil: ${resumen.total.hallazgos}`)

    fs.mkdirSync(path.join(RAIZ, "evidencia", "estatico"), { recursive: true })
    fs.writeFileSync(path.join(RAIZ, "evidencia", "estatico", "eslint.json"), JSON.stringify(resumen, null, 1), "utf8")
    fs.writeFileSync(path.join(RAIZ, "evidencia", "estatico", "eslint.txt"), lineas.join("\n"), "utf8")
    console.log(lineas.join("\n"))
}

main().catch(e => { console.error(e); process.exit(1) })
