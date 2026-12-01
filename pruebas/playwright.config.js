/**
 * @fileoverview Configuracion de Playwright para los casos de nivel sistema.
 *
 * La evidencia se deposita en evidencia/sistema/. Los nombres llevan el alcance de
 * requerimientos y, cuando aplica, el motor de persistencia con el que se corrio,
 * porque la suite se ejecuta una vez por cada valor de DB_TYPE.
 */

const { defineConfig } = require("@playwright/test")

const MOTOR = process.env.QA_DB_TYPE || "mongo"
const EVIDENCIA = "../evidencia/sistema"

module.exports = defineConfig({
    testDir: "./sistema",
    testMatch: "**/*.spec.js",
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 60000,
    expect: { timeout: 10000 },
    reporter: [
        ["list"],
        ["json", { outputFile: `${EVIDENCIA}/playwright-${MOTOR}.json` }],
        ["html", { outputFolder: `${EVIDENCIA}/reporte-${MOTOR}`, open: "never" }]
    ],
    outputDir: `${EVIDENCIA}/trazas-${MOTOR}`,
    use: {
        baseURL: process.env.QA_BASE_URL || "http://localhost",
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        video: "off",
        ignoreHTTPSErrors: true
    },
    projects: [
        { name: "chromium", use: { browserName: "chromium" } }
    ]
})
