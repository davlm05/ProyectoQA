const { test } = require("node:test")
const assert = require("node:assert/strict")
const crypto = require("node:crypto")
const { nombre, register, login, nuevoUsuario, tokenAdmin, decodeJwt, rolesOf, cfg, uid } = require("../lib/auth")
const { call } = require("../lib/http")

const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url")

test("CP-SEG-RNF01-01 El registro no permite asignarse el rol admin", async (t) => {
  const username = nombre("adm")
  const r = await register(t.name, { username, email: `${username}@example.com`, password: cfg.PASSWORD, role: "admin" })
  if (r.status >= 400) return // rechazado: correcto
  const l = await login(t.name, username)
  assert.equal(l.status, 200, l.text)
  assert.ok(!rolesOf(l.json.access_token).includes("admin"),
    "ESCALADA DE PRIVILEGIOS: el usuario se registró con el rol admin sin autorización")
  const u = await call(t.name, "GET", `${cfg.BASE}/users`, { token: l.json.access_token })
  assert.equal(u.status, 403, "El nuevo usuario pudo listar usuarios")
})

test("CP-SEG-RNF01-02 Los endpoints protegidos rechazan solicitudes sin credenciales válidas", async (t) => {
  const cabeceras = {
    "sin cabecera": {},
    "Bearer vacío": { Authorization: "Bearer " },
    "esquema Basic": { Authorization: "Basic abc" },
    "token mal formado": { Authorization: "Bearer abc.def.ghi" },
  }
  const fallos = []
  for (const ruta of ["restaurants", "orders"]) {
    for (const [nom, headers] of Object.entries(cabeceras)) {
      const r = await call(t.name, "GET", `${cfg.BASE}/${ruta}`, { headers })
      if (r.status !== 401 || !/Access denied/i.test(r.text)) fallos.push(`${ruta} / ${nom}: ${r.status} ${r.text.slice(0, 80)}`)
    }
  }
  assert.deepEqual(fallos, [])
})

test("CP-SEG-RNF01-03 Un token manipulado es rechazado", async (t) => {
  const u = await nuevoUsuario(t.name, "tok")
  const [h, p, s] = u.token.split(".")
  const payload = decodeJwt(u.token)
  payload.resource_access = { [cfg.CLIENT]: { roles: ["admin", "user"] } }
  const falsos = { "payload editado con rol admin": `${h}.${b64(payload)}.${s}`, "alg=none sin firma": `${b64({ alg: "none", typ: "JWT" })}.${b64(payload)}.` }
  try {
    const certs = await (await fetch(`${cfg.KC_URL}/realms/${cfg.REALM}/protocol/openid-connect/certs`)).json()
    const jwk = certs.keys.find((k) => k.use === "sig") || certs.keys[0]
    const pem = crypto.createPublicKey({ key: jwk, format: "jwk" }).export({ type: "spki", format: "pem" })
    const head = b64({ alg: "HS256", typ: "JWT" })
    const firma = crypto.createHmac("sha256", pem).update(`${head}.${b64(payload)}`).digest("base64url")
    falsos["HS256 firmado con la clave pública"] = `${head}.${b64(payload)}.${firma}`
  } catch (e) {
    t.diagnostic("No se pudo obtener la clave pública de Keycloak; se omite la variante HS256: " + e.message)
  }
  const fallos = []
  for (const [nom, tok] of Object.entries(falsos)) {
    const r = await call(t.name, "GET", `${cfg.BASE}/users`, { token: tok })
    if (r.status !== 401) fallos.push(`${nom}: ${r.status}`)
  }
  assert.deepEqual(fallos, [])
})

test("CP-SEG-RNF01-04 Cada rol accede a lo que le corresponde", async (t) => {
  const admin = await tokenAdmin(t.name)
  if (!admin) return t.skip("Falta QA_ADMIN_USERNAME / QA_ADMIN_PASSWORD (usuario admin creado en Keycloak)")
  const u = await nuevoUsuario(t.name, "rol")
  const g = (tok, ruta) => call(t.name, "GET", `${cfg.BASE}/${ruta}`, { token: tok })
  assert.equal((await g(u.token, "restaurants")).status, 200, "user no puede leer restaurantes")
  assert.equal((await g(admin, "restaurants")).status, 200, "admin no puede leer restaurantes")
  const uu = await g(u.token, "users")
  assert.equal(uu.status, 403, "user pudo listar usuarios")
  assert.equal(uu.json?.error, "Forbidden")
  assert.equal((await g(admin, "users")).status, 200, "admin no puede listar usuarios")
  const body = { name: `QA restaurante ${uid}`, address: "Dirección de prueba", description: "creado por la suite" }
  assert.equal((await call(t.name, "POST", `${cfg.BASE}/restaurants`, { token: u.token, json: body })).status, 403, "user pudo crear restaurantes")
  const c = await call(t.name, "POST", `${cfg.BASE}/restaurants`, { token: admin, json: body })
  assert.ok(c.status >= 200 && c.status < 300, `admin no pudo crear: ${c.status} ${c.text}`)
})

test("CP-SEG-RNF01-06 Un token expirado es rechazado (espera 301 s; requiere RUN_SLOW=1)", { timeout: 360000 }, async (t) => {
  if (!cfg.RUN_SLOW) return t.skip("Prueba lenta: poner RUN_SLOW=1 en .env")
  const u = await nuevoUsuario(t.name, "exp")
  const antes = await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: u.token })
  assert.equal(antes.status, 200)
  await new Promise((r) => setTimeout(r, 301000))
  const despues = await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: u.token })
  assert.equal(despues.status, 401, "El token expirado sigue siendo aceptado")
  const l = await login(t.name, u.username)
  assert.equal((await call(t.name, "GET", `${cfg.BASE}/restaurants`, { token: l.json.access_token })).status, 200)
})

test("CP-SEG-RNF01-07 El servicio de búsqueda y la reindexación exigen autenticación", async (t) => {
  const u = await nuevoUsuario(t.name, "bus")
  const sinToken = await call(t.name, "POST", `${cfg.SEARCH}/reindex`, {})
  const conUser = await call(t.name, "POST", `${cfg.SEARCH}/reindex`, { token: u.token })
  const lectura = await call(t.name, "GET", `${cfg.SEARCH}/products?q=pizza`, {})
  t.diagnostic(`Búsqueda sin token: ${lectura.status} (no hay criterio fijado en el enunciado; registrar en la matriz)`)
  assert.ok([401, 403].includes(sinToken.status), `POST /search/reindex sin token respondió ${sinToken.status}: la reindexación es pública`)
  assert.ok([401, 403].includes(conUser.status), `POST /search/reindex con rol user respondió ${conUser.status}`)
})
