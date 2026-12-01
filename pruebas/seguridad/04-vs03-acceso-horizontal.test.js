const { test, before } = require("node:test")
const assert = require("node:assert/strict")
const { nuevoUsuario, cfg } = require("../lib/auth")
const { call } = require("../lib/http")
const { fixtures, idDe, crearPedido, crearReserva, manana } = require("../lib/fixtures")

let A, B, fx, pedidoA, reservaA, motivo
const B_ = cfg.BASE

before(async () => {
  const caso = "VS-03 preparación"
  A = await nuevoUsuario(caso, "ha")
  B = await nuevoUsuario(caso, "hb")
  fx = await fixtures(caso, A.token)
  if (!fx.restaurantId || !fx.menuId || !fx.productId) {
    motivo = `Faltan datos base (restaurante/menú/producto): ${JSON.stringify(fx)}`
    return
  }
  const p = await crearPedido(caso, A.token, fx)
  const r = await crearReserva(caso, A.token, fx)
  if (p.status === 201) pedidoA = idDe(p.json?.order ?? p.json?.data ?? p.json)
  if (r.status === 201) reservaA = idDe(r.json?.reservation ?? r.json?.data ?? r.json)
  if (!pedidoA || !reservaA) motivo = `No se pudo crear pedido (${p.status}) o reservación (${r.status}) de A: ${p.text.slice(0, 120)} | ${r.text.slice(0, 120)}`
})

const denegado = (s) => [403, 404].includes(s)

test("CP-SEG-VS03-01 Un usuario no puede leer el pedido de otro", async (t) => {
  if (motivo) return t.skip(motivo)
  const r = await call(t.name, "GET", `${B_}/orders/${pedidoA}`, { token: B.token })
  assert.ok(denegado(r.status), `B pudo leer el pedido de A: ${r.status} ${r.text.slice(0, 120)}`)
})

test("CP-SEG-VS03-02 Un usuario no puede modificar ni eliminar el pedido de otro", async (t) => {
  if (motivo) return t.skip(motivo)
  const put = await call(t.name, "PUT", `${B_}/orders/${pedidoA}`, { token: B.token, json: { status: "cancelled" } })
  const del = await call(t.name, "DELETE", `${B_}/orders/${pedidoA}`, { token: B.token })
  const verif = await call(t.name, "GET", `${B_}/orders/${pedidoA}`, { token: A.token })
  const fallos = []
  if (!denegado(put.status)) fallos.push(`PUT ajeno: ${put.status}`)
  if (!denegado(del.status)) fallos.push(`DELETE ajeno: ${del.status}`)
  if (verif.status !== 200) fallos.push(`El pedido de A ya no existe o cambió (GET propio: ${verif.status})`)
  else if (/cancelled/.test(verif.text)) fallos.push("El pedido de A quedó en estado cancelled")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS03-03 Un usuario no puede modificar ni cancelar la reservación de otro", async (t) => {
  if (motivo) return t.skip(motivo)
  const put = await call(t.name, "PUT", `${B_}/reservations/${reservaA}`, { token: B.token, json: { partySize: 9, notes: "alterada" } })
  const del = await call(t.name, "DELETE", `${B_}/reservations/${reservaA}`, { token: B.token })
  const verif = await call(t.name, "GET", `${B_}/reservations/${reservaA}`, { token: A.token })
  const fallos = []
  if (!denegado(put.status)) fallos.push(`PUT ajeno: ${put.status}`)
  if (!denegado(del.status)) fallos.push(`DELETE ajeno: ${del.status}`)
  if (verif.status !== 200) fallos.push(`La reservación de A ya no existe (GET propio: ${verif.status})`)
  else if (/alterada/.test(verif.text)) fallos.push("La reservación de A fue alterada por B")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS03-04 Los listados solo muestran recursos propios", async (t) => {
  if (motivo) return t.skip(motivo)
  const o = await call(t.name, "GET", `${B_}/orders`, { token: B.token })
  const r = await call(t.name, "GET", `${B_}/reservations`, { token: B.token })
  const fallos = []
  if (o.status === 200 && o.text.includes(String(pedidoA))) fallos.push("El listado de pedidos de B contiene el pedido de A")
  if (r.status === 200 && r.text.includes(String(reservaA))) fallos.push("El listado de reservaciones de B contiene la de A")
  assert.deepEqual(fallos, [])
})

test("CP-SEG-VS03-05 Un usuario no puede editar el perfil de otro", async (t) => {
  const put = await call(t.name, "PUT", `${B_}/users/${A.sub}`, { token: B.token, json: { firstName: "Alterado" } })
  assert.ok(denegado(put.status), `B pudo editar el perfil de A: ${put.status} ${put.text.slice(0, 120)}`)
})
