// CP-SEG-RNF01-05: recorre la matriz de controles de acceso (matriz.json, generada desde la hoja
// "Controles de acceso") sin token, como user y como admin. Escribe reportes/controles_acceso.csv
// con los status obtenidos, en el mismo orden que la hoja, listos para pegar en las columnas amarillas.
const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const { nuevoUsuario, tokenAdmin, cfg, uid } = require("../lib/auth")
const { call } = require("../lib/http")
const { fixtures, idDe, crearPedido, crearReserva, manana } = require("../lib/fixtures")

const filas = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "matriz.json"), "utf8"))
// id con formato válido pero inexistente (así un 500 indica un defecto real y no un id mal formado)
const NOEXISTE = cfg.DB_TYPE === "postgres" ? "999999999" : "000000000000000000000000"

function permitido(esp, obt) {
  if (esp === "" || obt === "" || obt == null) return null
  if (String(esp).includes(String(obt))) return true
  return String(esp).includes("2xx") && obt >= 200 && obt < 300
}

test("CP-SEG-RNF01-05 Matriz completa de controles de acceso", async (t) => {
  const caso = t.name
  const U = await nuevoUsuario(caso, "mx")
  const B = await nuevoUsuario(caso, "mxb") // "otro usuario" para las filas de recursos ajenos
  const admin = await tokenAdmin(caso)
  if (!admin) t.diagnostic("Sin QA_ADMIN_*: la columna admin queda vacía")
  const fx = await fixtures(caso, U.token)
  let pedidoU, reservaU
  if (fx.restaurantId && fx.menuId && fx.productId) {
    const p = await crearPedido(caso, U.token, fx)
    const r = await crearReserva(caso, U.token, fx)
    pedidoU = p.status === 201 ? idDe(p.json?.order ?? p.json?.data ?? p.json) : undefined
    reservaU = r.status === 201 ? idDe(r.json?.reservation ?? r.json?.data ?? r.json) : undefined
  } else t.diagnostic("Faltan datos base (restaurante/menú/producto): las filas de pedidos y reservaciones usan ids inexistentes")

  const base = `${cfg.BASE}`
  function destino(f, rol) {
    const otro = /OTRO/.test(f.path)
    let p = f.path.replace(" (id de OTRO usuario)", "").replace(" (de OTRO usuario)", "")
    let url = p.startsWith("http") ? p : cfg.BASE.replace(/\/api$/, "") + p
    let json
    const recurso = p.split("/")[2]
    if (p.includes(":id")) {
      let id = NOEXISTE
      if (f.method === "GET" && ["restaurants", "menus", "products"].includes(recurso)) {
        id = ({ restaurants: fx.restaurantId, menus: fx.menuId, products: fx.productId })[recurso] ?? NOEXISTE
      } else if (recurso === "orders") id = pedidoU ?? NOEXISTE
      else if (recurso === "reservations") id = reservaU ?? NOEXISTE
      else if (recurso === "users" && otro) id = U.sub
      url = url.replace(":id", encodeURIComponent(id))
    }
    if (f.method === "POST" || f.method === "PUT") {
      if (recurso === "restaurants") json = { name: `QA matriz ${uid}`, address: "qa" }
      else if (recurso === "menus") json = { name: `QA menú ${uid}`, description: "qa" }
      else if (recurso === "products") json = { name: `QA producto ${uid}`, description: "qa", price: 1 }
      else if (recurso === "orders") json = f.method === "PUT" ? { status: "cancelled" } : { restaurantId: fx.restaurantId, items: [{ menuId: fx.menuId, productId: fx.productId, quantity: 1 }] }
      else if (recurso === "reservations") json = f.method === "PUT" ? { notes: "qa" } : { restaurantId: fx.restaurantId, partySize: 2, reservationDate: manana() }
      else if (recurso === "users") json = { firstName: "QA" }
    }
    return { url, json, otro }
  }

  const lineas = ["endpoint,metodo,sin_token,user,admin"]
  const incorrectos = []
  for (const f of filas) {
    const resultado = { sin: "", user: "", admin: "" }
    for (const [rol, esp] of [["sin", f.sin], ["user", f.user], ["admin", f.admin]]) {
      if (rol === "admin" && !admin) continue
      if (esp === "" && !/search/.test(f.path)) continue
      const d = destino(f, rol)
      const token = rol === "sin" ? undefined : rol === "admin" ? admin : (d.otro ? B.token : U.token)
      const r = await call(caso, f.method, d.url, { token, json: d.json })
      resultado[rol] = r.status
      if (permitido(esp, r.status) === false) incorrectos.push(`${f.method} ${f.path} [${rol}]: esperado ${esp}, obtenido ${r.status}`)
    }
    lineas.push(`"${f.path}",${f.method},${resultado.sin},${resultado.user},${resultado.admin}`)
  }
  fs.writeFileSync(path.join(__dirname, "..", "reportes", "controles_acceso.csv"), lineas.join("\n") + "\n")
  assert.deepEqual(incorrectos, [], "Controles de acceso que no coinciden con lo esperado")
})
