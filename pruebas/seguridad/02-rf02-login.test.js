const { test } = require("node:test")
const assert = require("node:assert/strict")
const { nombre, register, login, nuevoUsuario, decodeJwt, rolesOf, cfg } = require("../lib/auth")
const { call } = require("../lib/http")

let usuario
const A = async (t) => (usuario ||= await nuevoUsuario(t.name, "l"))

test("CP-AF-RF02-01 Login válido entrega los tokens", async (t) => {
  const u = await A(t)
  const l = await login(t.name, u.username)
  assert.equal(l.status, 200, l.text)
  assert.ok(l.json.access_token && l.json.refresh_token, "Faltan tokens")
  assert.equal(l.json.expires_in, 300)
  const c = decodeJwt(l.json.access_token)
  assert.equal(c.preferred_username, u.username)
  assert.ok(rolesOf(l.json.access_token).includes("user"))
})

test("CP-AF-RF02-02 Login rechaza una contraseña incorrecta", async (t) => {
  const u = await A(t)
  const l = await login(t.name, u.username, "Incorrecta-123")
  assert.equal(l.status, 401, l.text)
  assert.equal(l.json?.error, "Invalid credentials")
  assert.ok(!l.json?.access_token)
})

test("CP-AF-RF02-03 Login rechaza un usuario inexistente sin revelar su existencia", async (t) => {
  const u = await A(t)
  const malPass = await login(t.name, u.username, "Incorrecta-123")
  const noExiste = await login(t.name, "qa_no_existe_" + Date.now(), cfg.PASSWORD)
  assert.equal(noExiste.status, 401)
  assert.deepEqual(noExiste.json, malPass.json, "El mensaje distingue usuario inexistente de contraseña incorrecta")
})

test("CP-AF-RF02-04 Login rechaza solicitudes sin credenciales", async (t) => {
  const variantes = {
    "sin username": { password: "x" },
    "sin password": { username: "x" },
    "username vacío": { username: "", password: "x" },
    "cuerpo vacío": {},
  }
  const fallos = []
  for (const [nom, json] of Object.entries(variantes)) {
    const r = await call(t.name, "POST", `${cfg.BASE}/auth/login`, { json })
    if (r.status !== 400 || r.json?.error !== "username and password are required") fallos.push(`${nom}: ${r.status} ${r.text}`)
  }
  assert.deepEqual(fallos, [])
})

test("CP-AF-RF02-05 Login ignora mayúsculas del username y respeta las de la contraseña", async (t) => {
  const u = await A(t)
  const a = await login(t.name, u.username.toUpperCase())
  assert.equal(a.status, 200, "(supuesto) el username no distingue mayúsculas: " + a.text)
  const b = await login(t.name, u.username, cfg.PASSWORD.toLowerCase())
  assert.equal(b.status, 401, "La contraseña no debe ser insensible a mayúsculas")
})

test("CP-AF-RF02-06 Login rechaza tipos de dato inválidos", async (t) => {
  const variantes = {
    "username numérico": { username: 123, password: "x" },
    "password arreglo": { username: "x", password: ["a"] },
    "objetos con operadores": { username: { $ne: null }, password: { $ne: null } },
  }
  const fallos = []
  for (const [nom, json] of Object.entries(variantes)) {
    const r = await call(t.name, "POST", `${cfg.BASE}/auth/login`, { json })
    if (![400, 401].includes(r.status)) fallos.push(`${nom}: ${r.status} ${r.text.slice(0, 120)}`)
  }
  assert.deepEqual(fallos, [], "Debe responder 400 o 401, sin 500 ni tokens")
})
