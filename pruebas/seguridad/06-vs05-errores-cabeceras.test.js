const { test } = require("node:test")
const assert = require("node:assert/strict")
const { nuevoUsuario, tokenAdmin, cfg, uid } = require("../lib/auth")
const { call } = require("../lib/http")

const FILTRA = /node_modules|\bat\s+\S+\s+\(.*:\d+:\d+\)|SyntaxError|TypeError|ECONNREFUSED|stack/i

test("CP-SEG-VS05-01 El contenido con scripts se devuelve como datos y no se ejecuta", async (t) => {
  const admin = await tokenAdmin(t.name)
  if (!admin) return t.skip("Falta el usuario admin de prueba")
  const nombre = "<script>alert(1)</script>"
  const c = await call(t.name, "POST", `${cfg.BASE}/restaurants`, { token: admin, json: { name: nombre, address: "qa " + uid } })
  assert.ok(c.status < 500, `POST con script en el nombre: ${c.status}`)
  const g = await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: admin })
  assert.match(g.headers["content-type"] || "", /application\/json/, "La respuesta no es application/json")
  if (g.text.includes(nombre)) t.diagnostic("HALLAZGO (severidad baja): el valor con <script> se almacena y devuelve sin sanear")
})

test("CP-SEG-VS05-02 Cabeceras de seguridad y política CORS", async (t) => {
  const u = await nuevoUsuario(t.name, "hdr")
  const h = await call(t.name, "GET", `${cfg.BASE}/health`, {})
  const o = await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: u.token, headers: { Origin: "http://evil.example" } })
  const fallos = []
  if ((h.headers["x-content-type-options"] || "").toLowerCase() !== "nosniff") fallos.push("Falta X-Content-Type-Options: nosniff")
  if (h.headers["x-powered-by"]) fallos.push(`Expone X-Powered-By: ${h.headers["x-powered-by"]}`)
  if (o.headers["access-control-allow-origin"] === "*") fallos.push("CORS devuelve Access-Control-Allow-Origin: * en un endpoint autenticado")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS05-03 Los errores no filtran información interna", async (t) => {
  const u = await nuevoUsuario(t.name, "err")
  const pruebas = {
    "JSON malformado": () => call(t.name, "POST", `${cfg.BASE}/auth/login`, { rawBody: "{bad json" }),
    "ruta inexistente": () => call(t.name, "GET", `${cfg.BASE}/nada`, { token: u.token }),
    "id inválido": () => call(t.name, "GET", `${cfg.BASE}/restaurants/abc`, { token: u.token }),
    "método no soportado": () => call(t.name, "PATCH", `${cfg.BASE}/restaurants`, { token: u.token, json: {} }),
    "cuerpo de 2 MB": () => call(t.name, "POST", `${cfg.BASE}/auth/login`, { json: { username: "x", password: "y".repeat(2 * 1024 * 1024) } }),
  }
  const fallos = []
  for (const [nom, fn] of Object.entries(pruebas)) {
    const r = await fn()
    if (r.status >= 500 || r.status === 0) fallos.push(`${nom}: ${r.status || r.error}`)
    else if (FILTRA.test(r.text)) fallos.push(`${nom}: el cuerpo contiene información interna: ${r.text.slice(0, 120)}`)
  }
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS05-04 Escaneo pasivo con OWASP ZAP (manual)", async (t) => {
  t.skip("Manual: ejecutar ZAP en modo pasivo y exportar el reporte HTML (ver README)")
})
