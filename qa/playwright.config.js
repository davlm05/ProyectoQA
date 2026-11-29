/**
 * @fileoverview Configuracion de Playwright para los casos de nivel sistema del alcance
 */

const { defineConfig } = require("@playwright/test")

module.exports = defineConfig({
    testDir: "./tests/system",
    testMatch: "**/*.spec.js",
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 60000,
    expect: { timeout: 10000 },
    reporter: [
        ["list"],
        ["json", { outputFile: "evidencia/sistema-playwright.json" }],
        ["html", { outputFolder: "evidencia/sistema-playwright-html", open: "never" }]
    ],
    outputDir: "evidencia/sistema-playwright-trazas",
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
