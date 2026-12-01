/**
 * @fileoverview Configuracion de ESLint 10 (flat config) para el analisis estatico del SUT.
 */

const js = require("@eslint/js")
const sonarjs = require("eslint-plugin-sonarjs")

module.exports = [
    js.configs.recommended,
    sonarjs.configs.recommended,
    {
        files: ["**/*.js"],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: "commonjs",
            globals: {
                require: "readonly",
                module: "writable",
                process: "readonly",
                console: "readonly",
                __dirname: "readonly",
                Buffer: "readonly",
                setTimeout: "readonly",
                URL: "readonly"
            }
        },
        rules: {
            complexity: ["warn", 10],
            "max-depth": ["warn", 4],
            "max-lines-per-function": ["warn", { max: 60, skipComments: true, skipBlankLines: true }],
            "no-unused-vars": "warn",
            "no-console": "off"
        }
    }
]
