const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")
const { nombre, register, login, cfg } = require("../lib/auth")
const { call } = require("../lib/http")

test("CP-SEG-VS06-01 Se rechazan contraseñas débiles", async (t) => {
  const fallos = []
  for (const [i, pw] of ["1", "password", "aaaaaaaa"].entries()) {
    const username = nombre("w" + i)
    const r = await register(t.name, { username, email: `${username}@example.com`, password: pw })
    if (r.status < 400 || r.status >= 500) fallos.push(`password "${pw}": ${r.status}`)
  }
  assert.deepEqual(fallos, [], "Se aceptaron contraseñas triviales (supuesto: debe existir una política mínima)")
})

test("CP-SEG-VS06-02 Protección ante intentos repetidos de login (requiere RUN_BRUTE=1)", async (t) => {
  if (!cfg.RUN_BRUTE) return t.skip("Poner RUN_BRUTE=1 en .env; ejecutar al final de la jornada")
  const username = nombre("bf")
  assert.equal((await register(t.name, { username, email: `${username}@example.com`, password: cfg.PASSWORD })).status, 201)
  const estados = []
  for (let i = 0; i < 20; i++) estados.push((await login(t.name, username, "Mala-" + i)).status)
  const final = await login(t.name, username)
  const bloqueo = estados.some((s) => [429, 423].includes(s)) || final.status !== 200
  assert.ok(bloqueo, "20 intentos fallidos y el siguiente login correcto funciona: no hay limitación ni bloqueo")
})

test("CP-SEG-VS06-03 Los datos sensibles no aparecen en respuestas ni registros", async (t) => {
  const username = nombre("sens")
  const pw = "Sensible-" + Date.now() + "#x"
  const r = await register(t.name, { username, email: `${username}@example.com`, password: pw })
  const l = await login(t.name, username, pw)
  const fallos = []
  for (const x of [r, l]) {
    if (x.text.includes(pw)) fallos.push("Una respuesta contiene la contraseña")
    if (/client_secret/i.test(x.text)) fallos.push("Una respuesta contiene client_secret")
  }
  if (cfg.COMPOSE_DIR) {
    try {
      const logs = execFileSync("docker", ["compose", "logs", "--no-color", "api"], { cwd: cfg.COMPOSE_DIR, encoding: "utf8", maxBuffer: 50 * 1024 * 1024 })
      if (logs.includes(pw)) fallos.push("Los logs de la API contienen la contraseña")
      if (/USER ROLES/.test(logs)) fallos.push('Los logs imprimen los roles del usuario ("USER ROLES")')
      if (/eyJ[A-Za-z0-9_-]{20,}\./.test(logs)) fallos.push("Los logs contienen un token JWT")
    } catch (e) {
      t.diagnostic("No se pudieron leer los logs con docker compose: " + e.message.split("\n")[0])
    }
  } else t.diagnostic("COMPOSE_DIR vacío: revisar a mano `docker compose logs api` (parte del caso)")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS06-04 Sin secretos por defecto en el código y la configuración (revisión estática)", async (t) => {
  if (!cfg.REPO_DIR) return t.skip("Poner REPO_DIR en .env con la ruta del código del sistema")
  const leer = (...p) => { try { return fs.readFileSync(path.join(cfg.REPO_DIR, ...p), "utf8") } catch { return "" } }
  const fallos = []
  const app = leer("microservices", "api", "src", "app.js")
  if (/\|\|\s*["']dev-secret["']/.test(app)) fallos.push('app.js usa "dev-secret" como secreto de sesión por defecto')
  const gi = leer(".gitignore")
  if (!/^\.env\s*$/m.test(gi)) fallos.push(".env no está en .gitignore")
  const env = leer(".env")
  if (/(PASSWORD|SECRET)\s*=\s*(admin|password|123456|secret)\s*$/im.test(env)) fallos.push(".env contiene credenciales triviales")
  assert.deepEqual(fallos, [])
})
