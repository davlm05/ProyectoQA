# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: CP-AF-RF03-06.e2e.spec.js >> RF-03 y RF-05 | Flujo punta a punta del catalogo >> CP-AF-RF05-07 (negativo): un identificador invalido responde 400 o 404, nunca 500
- Location: tests\system\CP-AF-RF03-06.e2e.spec.js:127:5

# Error details

```
Error: restaurantes devolvio 500

expect(received).toContain(expected) // indexOf

Expected value: 500
Received array: [400, 404]
```

# Test source

```ts
  41  | 
  42  |     test("CP-AF-RF03-06 (camino feliz): un admin crea, lee y elimina un restaurante", async () => {
  43  |         const { api, token } = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
  44  |         const cabeceras = { Authorization: `Bearer ${token}` }
  45  |         const nombre = `Restaurante sintetico QA ${Date.now()}`
  46  | 
  47  |         const creacion = await api.post("/api/restaurants", {
  48  |             headers: cabeceras,
  49  |             data: { name: nombre, description: "Dato sintetico", address: "Direccion sintetica 300" }
  50  |         })
  51  |         expect(creacion.status()).toBe(201)
  52  |         const creado = await creacion.json()
  53  |         const id = creado.id ?? creado._id
  54  | 
  55  |         const lectura = await api.get(`/api/restaurants/${id}`, { headers: cabeceras })
  56  |         expect(lectura.status()).toBe(200)
  57  |         expect((await lectura.json()).name).toBe(nombre)
  58  | 
  59  |         const borrado = await api.delete(`/api/restaurants/${id}`, { headers: cabeceras })
  60  |         expect(borrado.status()).toBe(200)
  61  | 
  62  |         // RESULTADO OBTENIDO (ejecucion del 28/11/2026): 200 en lugar de 404. El recurso
  63  |         // se elimino de la base, pero GET /restaurants/:id lo sigue devolviendo desde la
  64  |         // cache de Redis durante el TTL de 300 s, porque la ruta DELETE no invalida la
  65  |         // clave (defecto D-EF-01). Este caso queda FALLIDO a proposito: es la
  66  |         // manifestacion mas grave del defecto, el sistema afirma que existe un recurso
  67  |         // que ya borro.
  68  |         const lecturaPosterior = await api.get(`/api/restaurants/${id}`, { headers: cabeceras })
  69  |         expect(lecturaPosterior.status()).toBe(404)
  70  |     })
  71  | 
  72  |     test("CP-AF-RF03-07 (negativo): un usuario con rol user no puede mutar el catalogo", async () => {
  73  |         const { api, token } = await iniciarSesion(process.env.QA_USER_USER, process.env.QA_USER_PASSWORD)
  74  |         const cabeceras = { Authorization: `Bearer ${token}` }
  75  | 
  76  |         const lectura = await api.get("/api/restaurants", { headers: cabeceras })
  77  |         expect(lectura.status(), "la lectura si esta permitida a cualquier autenticado").toBe(200)
  78  | 
  79  |         const creacion = await api.post("/api/restaurants", {
  80  |             headers: cabeceras,
  81  |             data: { name: "Restaurante sintetico QA sin permiso", address: "Direccion sintetica 400" }
  82  |         })
  83  |         expect(creacion.status(), "la escritura exige rol admin").toBe(403)
  84  | 
  85  |         const creacionProducto = await api.post("/api/products", {
  86  |             headers: cabeceras,
  87  |             data: { menuId: 1, name: "Producto sintetico QA sin permiso", price: 1000 }
  88  |         })
  89  |         expect(creacionProducto.status()).toBe(403)
  90  |     })
  91  | 
  92  |     test("CP-AF-RF03-08 (negativo): sin token, la superficie del catalogo responde 401", async () => {
  93  |         const api = await request.newContext({ baseURL: BASE })
  94  | 
  95  |         for (const ruta of ["/api/restaurants", "/api/restaurants/1", "/api/products", "/api/products/1"]) {
  96  |             const respuesta = await api.get(ruta)
  97  |             expect(respuesta.status(), `${ruta} sin token`).toBe(401)
  98  |         }
  99  |     })
  100 | 
  101 |     test("CP-AF-RF05-06 (camino feliz): un admin crea un producto y aparece en el listado", async () => {
  102 |         const { api, token } = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
  103 |         const cabeceras = { Authorization: `Bearer ${token}` }
  104 | 
  105 |         const menus = await api.get("/api/menus", { headers: cabeceras })
  106 |         expect(menus.status()).toBe(200)
  107 |         const listaMenus = await menus.json()
  108 |         expect(listaMenus.length, "se requiere al menos un menu sintetico cargado").toBeGreaterThan(0)
  109 |         const menuId = listaMenus[0].id ?? listaMenus[0]._id
  110 | 
  111 |         const nombre = `Producto sintetico QA ${Date.now()}`
  112 |         const creacion = await api.post("/api/products", {
  113 |             headers: cabeceras,
  114 |             data: { menuId, name: nombre, description: "Dato sintetico", price: 2500, isAvailable: true }
  115 |         })
  116 |         expect(creacion.status()).toBe(201)
  117 | 
  118 |         // Nota de ejecucion: si la lista llega desde la cache de Redis, este paso falla
  119 |         // por el defecto D-EF-01 y no por la persistencia. Se corre dos veces, separadas
  120 |         // por el TTL de 300 s, para distinguir una causa de la otra.
  121 |         const listado = await api.get("/api/products", { headers: cabeceras })
  122 |         expect(listado.status()).toBe(200)
  123 |         const nombres = (await listado.json()).map(p => p.name)
  124 |         expect(nombres).toContain(nombre)
  125 |     })
  126 | 
  127 |     test("CP-AF-RF05-07 (negativo): un identificador invalido responde 400 o 404, nunca 500", async () => {
  128 |         const { api, token } = await iniciarSesion(process.env.QA_ADMIN_USER, process.env.QA_ADMIN_PASSWORD)
  129 |         const cabeceras = { Authorization: `Bearer ${token}` }
  130 | 
  131 |         // Resultado esperado, escrito antes de ejecutar: la causa es una entrada del
  132 |         // cliente, asi que corresponde un error de cliente y no un error del servidor.
  133 |         const producto = await api.get("/api/products/no-es-un-id", { headers: cabeceras })
  134 |         expect([400, 404], `productos devolvio ${producto.status()}`).toContain(producto.status())
  135 | 
  136 |         // El mismo caso sobre restaurantes: aqui el DAO de Mongo convierte el texto con
  137 |         // new ObjectId(), que lanza un error ajeno a la jerarquia AppError, y el manejador
  138 |         // global lo traduce a 500 (defecto D-AF-06). El DAO de productos no convierte el
  139 |         // identificador, por eso los dos recursos no se comportan igual.
  140 |         const restaurante = await api.get("/api/restaurants/no-es-un-id", { headers: cabeceras })
> 141 |         expect([400, 404], `restaurantes devolvio ${restaurante.status()}`).toContain(restaurante.status())
      |                                                                             ^ Error: restaurantes devolvio 500
  142 |     })
  143 | 
  144 |     test("la pantalla /api/docs carga y expone la operacion de restaurantes", async ({ page }) => {
  145 |         await page.goto(`${BASE}/api/docs/`)
  146 |         // La pagina de Swagger UI anida dos elementos con la clase .swagger-ui (el
  147 |         // <section> contenedor y el <div> de la aplicacion), asi que el localizador debe
  148 |         // acotarse al primero; sin .first() Playwright falla por ambiguedad estricta.
  149 |         await expect(page.locator(".swagger-ui").first()).toBeVisible()
  150 |         await expect(page.getByText("/restaurants", { exact: false }).first()).toBeVisible()
  151 |     })
  152 | })
  153 | 
```