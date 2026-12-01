const { test } = require("node:test")
const assert = require("node:assert/strict")
const { nuevoUsuario, tokenAdmin, register, login, cfg, uid } = require("../lib/auth")
const { call } = require("../lib/http")

const sin500 = (r) => r.status > 0 && r.status < 500

test("CP-SEG-VS04-01 Inyección SQL en parámetros de ruta y campos de texto (usar con DB_TYPE=postgres)", async (t) => {
  const u = await nuevoUsuario(t.name, "sql")
  const fallos = []
  for (const payload of ["1' OR '1'='1", "1; DROP TABLE restaurants;--", "' UNION SELECT NULL--"]) {
    const r = await call(t.name, "GET", `${cfg.BASE}/restaurants/${encodeURIComponent(payload)}`, { token: u.token })
    if (![400, 404].includes(r.status)) fallos.push(`GET /restaurants/${payload}: ${r.status} ${r.text.slice(0, 100)}`)
  }
  const admin = await tokenAdmin(t.name)
  if (admin) {
    const w = await call(t.name, "POST", `${cfg.BASE}/restaurants`, {
      token: admin, json: { name: "x'); DROP TABLE restaurants;--", address: "qa " + uid },
    })
    if (w.status >= 500) fallos.push(`POST con SQL en el nombre: ${w.status}`)
    const ok = await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: admin })
    if (ok.status !== 200) fallos.push(`Después del payload, GET /restaurants responde ${ok.status} (¿tabla eliminada?)`)
  } else t.diagnostic("Sin QA_ADMIN_*: se omite el payload en el cuerpo del POST")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS04-02 Inyección NoSQL en cuerpos y consultas (usar con DB_TYPE=mongo)", async (t) => {
  const u = await nuevoUsuario(t.name, "nosql")
  const fallos = []
  const l = await call(t.name, "POST", `${cfg.BASE}/auth/login`, { json: { username: { $ne: null }, password: { $ne: null } } })
  if (![400, 401].includes(l.status) || l.json?.access_token) fallos.push(`login con operadores: ${l.status}`)
  const q = await call(t.name, "GET", `${cfg.BASE}/restaurants?name[$ne]=x`, { token: u.token })
  if (!sin500(q)) fallos.push(`GET ?name[$ne]=x: ${q.status}`)
  const admin = await tokenAdmin(t.name)
  if (admin) {
    const w = await call(t.name, "POST", `${cfg.BASE}/restaurants`, { token: admin, json: { name: "qa", address: "qa", $where: "1==1" } })
    if (!sin500(w)) fallos.push(`POST con $where: ${w.status}`)
  }
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS04-03 Inyección de parámetros hacia Keycloak en el login", async (t) => {
  const u = await nuevoUsuario(t.name, "kc")
  const casos = {
    "password con &client_id=admin-cli": { username: u.username, password: "x&client_id=admin-cli" },
    "username con &grant_type=client_credentials": { username: u.username + "&grant_type=client_credentials", password: "cualquiera" },
  }
  const fallos = []
  for (const [nom, json] of Object.entries(casos)) {
    const r = await call(t.name, "POST", `${cfg.BASE}/auth/login`, { json })
    if (r.status !== 401 || r.json?.error !== "Invalid credentials" || r.json?.access_token) fallos.push(`${nom}: ${r.status} ${r.text.slice(0, 120)}`)
  }
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS04-04 Búsqueda con caracteres especiales de consulta", async (t) => {
  const payloads = ["*", 'a" OR "b', '{"match_all":{}}', "\\", "A".repeat(5000)]
  const fallos = []
  for (const p of payloads) {
    const r = await call(t.name, "GET", `${cfg.SEARCH}/products?q=${encodeURIComponent(p)}`, {})
    const filtra = /elasticsearch|stack|at .*\(.*:\d+:\d+\)|exception/i.test(r.text)
    if (![200, 400].includes(r.status) || filtra) fallos.push(`q=${p.slice(0, 30)}: ${r.status}${filtra ? " (filtra información interna)" : ""}`)
  }
  assert.deepEqual(fallos, [])
})
