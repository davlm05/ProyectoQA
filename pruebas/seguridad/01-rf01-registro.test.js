const { test } = require("node:test")
const assert = require("node:assert/strict")
const { nombre, register, login, rolesOf, cfg } = require("../lib/auth")

const datos = (p, extra = {}) => {
  const username = nombre(p)
  return { username, email: `${username}@example.com`, password: cfg.PASSWORD, ...extra }
}

test("CP-AF-RF01-01 Registro válido crea el usuario con rol user", async (t) => {
  const d = datos("a")
  const r = await register(t.name, d)
  assert.equal(r.status, 201, r.text)
  assert.equal(r.json.message, "User registered successfully")
  assert.equal(r.json.username, d.username)
  assert.equal(r.json.role, "user")
  const l = await login(t.name, d.username)
  assert.equal(l.status, 200)
  const roles = rolesOf(l.json.access_token)
  assert.ok(roles.includes("user"), "El token no contiene el rol user")
  assert.ok(!roles.includes("admin"), "El token contiene admin y no debería")
})

test("CP-AF-RF01-02 Registro rechaza solicitudes con campos obligatorios faltantes", async (t) => {
  const base = datos("n")
  const variantes = {
    "sin email": { username: base.username, password: base.password },
    "sin password": { username: base.username, email: base.email },
    "sin username": { email: base.email, password: base.password },
    "cuerpo vacío": {},
  }
  const fallos = []
  for (const [nom, cuerpo] of Object.entries(variantes)) {
    const r = await register(t.name, cuerpo)
    if (r.status !== 400 || r.json?.error !== "username, email and password are required") {
      fallos.push(`${nom}: ${r.status} ${r.text}`)
    }
  }
  assert.deepEqual(fallos, [])
  const l = await login(t.name, base.username)
  assert.equal(l.status, 401, "Se creó un usuario con datos incompletos")
})

test("CP-AF-RF01-03 Registro rechaza un username duplicado", async (t) => {
  const d = datos("dup")
  assert.equal((await register(t.name, d)).status, 201)
  const r1 = await register(t.name, d)
  assert.equal(r1.status, 409, r1.text)
  assert.equal(r1.json?.error, "User already exists")
  const r2 = await register(t.name, { ...d, email: "otro_" + d.email })
  assert.equal(r2.status, 409, r2.text)
})

test("CP-AF-RF01-04 Rol inválido o ausente se resuelve a user", async (t) => {
  const fallos = []
  for (const [i, role] of ["superadmin", "", null, "USER"].entries()) {
    const d = datos("c" + i, { role })
    const r = await register(t.name, d)
    if (r.status !== 201 || r.json?.role !== "user") fallos.push(`role=${JSON.stringify(role)}: ${r.status} ${r.text}`)
    else {
      const l = await login(t.name, d.username)
      if (l.status !== 200 || !rolesOf(l.json.access_token).includes("user") || rolesOf(l.json.access_token).includes("admin")) {
        fallos.push(`role=${JSON.stringify(role)}: roles incorrectos en el token`)
      }
    }
  }
  assert.deepEqual(fallos, [])
})

test("CP-AF-RF01-05 Registro valida formato y longitud de los campos", async (t) => {
  const ok = datos("v")
  const variantes = {
    "email sin arroba": { ...ok, username: nombre("v1"), email: "sin-arroba" },
    "username de 1 caracter": { ...ok, username: "a", email: "a1@example.com" },
    "username de 300 caracteres": { ...ok, username: "u".repeat(300), email: "u300@example.com" },
    "email de 300 caracteres": { ...ok, username: nombre("v4"), email: "e".repeat(300) + "@example.com" },
    "password vacío": { ...ok, username: nombre("v5"), email: "v5@example.com", password: "" },
    "password de un espacio": { ...ok, username: nombre("v6"), email: "v6@example.com", password: " " },
  }
  const fallos = []
  for (const [nom, cuerpo] of Object.entries(variantes)) {
    const r = await register(t.name, cuerpo)
    if (r.status < 400 || r.status >= 500) fallos.push(`${nom}: ${r.status} ${r.text.slice(0, 120)}`)
  }
  assert.deepEqual(fallos, [], "Debe responder 4xx controlado (no 2xx ni 500)")
})

test("CP-AF-RF01-06 Registro y login con contraseña con caracteres especiales", async (t) => {
  const username = nombre("s")
  const password = "Ab&c=1+x%2F#"
  const r = await register(t.name, { username, email: `${username}@example.com`, password })
  assert.equal(r.status, 201, r.text)
  const l = await login(t.name, username, password)
  assert.equal(l.status, 200, `El login con la contraseña especial falló: ${l.status} ${l.text}`)
  assert.ok(l.json.access_token)
})
