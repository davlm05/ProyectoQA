# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: CP-AF-RF07-RF08.e2e.spec.js >> RF-07 y RF-08 | Flujos de punta a punta >> CP-FLX-RNF05-16 (frontera): el sistema debe exigir el cuerpo del pedido que documenta Swagger
- Location: tests\system\CP-AF-RF07-RF08.e2e.spec.js:131:5

# Error details

```
Error: omitir un campo obligatorio del cuerpo documentado debe responder 400

expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 201
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e6]:
    - generic [ref=e43]:
      - textbox [ref=e44]
      - button "Explore" [ref=e45] [cursor=pointer]
    - button [ref=e47] [cursor=pointer]
  - generic [ref=e51]:
    - generic [ref=e55]:
      - heading "Restaurant API 1.0.0 OAS 3.0" [level=1] [ref=e57]:
        - text: Restaurant API
        - generic [ref=e58]:
          - generic [ref=e59]: 1.0.0
          - generic [ref=e61]: OAS 3.0
      - paragraph [ref=e65]: API REST para gestión de reservas en restaurantes
    - button "Authorize" [ref=e69] [cursor=pointer]
    - generic [ref=e75]:
      - generic [ref=e77]:
        - heading [level=3] [ref=e78] [cursor=pointer]:
          - link "auth" [ref=e79]:
            - /url: "#/auth"
          - button "Collapse operation" [expanded] [ref=e80]
        - generic [ref=e84]:
          - generic [ref=e87] [cursor=pointer]:
            - button "POST /auth/login Inicio de sesión y obtención de JWT" [ref=e88]:
              - generic [ref=e89]: POST
              - generic [ref=e90]:
                - link "/auth/login" [ref=e92]:
                  - /url: "#/auth/post_auth_login"
                - generic [ref=e94]: Inicio de sesión y obtención de JWT
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e97]
            - button "post /auth/login" [ref=e100]
          - generic [ref=e105] [cursor=pointer]:
            - button "POST /auth/register Registro de un nuevo usuario" [ref=e106]:
              - generic [ref=e107]: POST
              - generic [ref=e108]:
                - link "/auth/register" [ref=e110]:
                  - /url: "#/auth/post_auth_register"
                - generic [ref=e112]: Registro de un nuevo usuario
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e115]
            - button "post /auth/register" [ref=e118]
      - generic [ref=e122]:
        - heading [level=3] [ref=e123] [cursor=pointer]:
          - link "menus" [ref=e124]:
            - /url: "#/menus"
          - button "Collapse operation" [expanded] [ref=e125]
        - generic [ref=e129]:
          - generic [ref=e132] [cursor=pointer]:
            - button "GET /menus Listar todos los menús" [ref=e133]:
              - generic [ref=e134]: GET
              - generic [ref=e135]:
                - link "/menus" [ref=e137]:
                  - /url: "#/menus/get_menus"
                - generic [ref=e138]: Listar todos los menús
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e141]
            - button "get /menus" [ref=e144]
          - generic [ref=e149] [cursor=pointer]:
            - button "POST /menus Crear un nuevo menú (solo admin)" [ref=e150]:
              - generic [ref=e151]: POST
              - generic [ref=e152]:
                - link "/menus" [ref=e154]:
                  - /url: "#/menus/post_menus"
                - generic [ref=e155]: Crear un nuevo menú (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e158]
            - button "post /menus" [ref=e161]
          - generic [ref=e166] [cursor=pointer]:
            - 'button "GET /menus/{id} Obtener detalles de un menú específico" [ref=e167]':
              - generic [ref=e168]: GET
              - generic [ref=e169]:
                - 'link "/menus/{id}" [ref=e171]':
                  - /url: "#/menus/get_menus__id_"
                - generic [ref=e173]: Obtener detalles de un menú específico
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e176]
            - 'button "get /menus/{id}" [ref=e179]'
          - generic [ref=e184] [cursor=pointer]:
            - 'button "PUT /menus/{id} Actualizar un menú existente (solo admin)" [ref=e185]':
              - generic [ref=e186]: PUT
              - generic [ref=e187]:
                - 'link "/menus/{id}" [ref=e189]':
                  - /url: "#/menus/put_menus__id_"
                - generic [ref=e191]: Actualizar un menú existente (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e194]
            - 'button "put /menus/{id}" [ref=e197]'
          - generic [ref=e202] [cursor=pointer]:
            - 'button "DELETE /menus/{id} Eliminar un menú (solo admin)" [ref=e203]':
              - generic [ref=e204]: DELETE
              - generic [ref=e205]:
                - 'link "/menus/{id}" [ref=e207]':
                  - /url: "#/menus/delete_menus__id_"
                - generic [ref=e209]: Eliminar un menú (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e212]
            - 'button "delete /menus/{id}" [ref=e215]'
      - generic [ref=e219]:
        - heading [level=3] [ref=e220] [cursor=pointer]:
          - link "orders" [ref=e221]:
            - /url: "#/orders"
          - button "Collapse operation" [expanded] [ref=e222]
        - generic [ref=e226]:
          - generic [ref=e229] [cursor=pointer]:
            - button "GET /orders Listar todos los pedidos" [ref=e230]:
              - generic [ref=e231]: GET
              - generic [ref=e232]:
                - link "/orders" [ref=e234]:
                  - /url: "#/orders/get_orders"
                - generic [ref=e235]: Listar todos los pedidos
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e238]
            - button "get /orders" [ref=e241]
          - generic [ref=e246] [cursor=pointer]:
            - button "POST /orders Realizar un pedido" [ref=e247]:
              - generic [ref=e248]: POST
              - generic [ref=e249]:
                - link "/orders" [ref=e251]:
                  - /url: "#/orders/post_orders"
                - generic [ref=e252]: Realizar un pedido
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e255]
            - button "post /orders" [ref=e258]
          - generic [ref=e263] [cursor=pointer]:
            - 'button "GET /orders/{id} Obtener detalles de un pedido" [ref=e264]':
              - generic [ref=e265]: GET
              - generic [ref=e266]:
                - 'link "/orders/{id}" [ref=e268]':
                  - /url: "#/orders/get_orders__id_"
                - generic [ref=e270]: Obtener detalles de un pedido
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e273]
            - 'button "get /orders/{id}" [ref=e276]'
          - generic [ref=e281] [cursor=pointer]:
            - 'button "PUT /orders/{id} Actualizar estado de un pedido" [ref=e282]':
              - generic [ref=e283]: PUT
              - generic [ref=e284]:
                - 'link "/orders/{id}" [ref=e286]':
                  - /url: "#/orders/put_orders__id_"
                - generic [ref=e288]: Actualizar estado de un pedido
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e291]
            - 'button "put /orders/{id}" [ref=e294]'
          - generic [ref=e299] [cursor=pointer]:
            - 'button "DELETE /orders/{id} Eliminar un pedido" [ref=e300]':
              - generic [ref=e301]: DELETE
              - generic [ref=e302]:
                - 'link "/orders/{id}" [ref=e304]':
                  - /url: "#/orders/delete_orders__id_"
                - generic [ref=e306]: Eliminar un pedido
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e309]
            - 'button "delete /orders/{id}" [ref=e312]'
      - generic [ref=e316]:
        - heading [level=3] [ref=e317] [cursor=pointer]:
          - link "Products" [ref=e318]:
            - /url: "#/Products"
          - button "Collapse operation" [expanded] [ref=e319]
        - generic [ref=e323]:
          - generic [ref=e326] [cursor=pointer]:
            - button "GET /products Listar todos los productos" [ref=e327]:
              - generic [ref=e328]: GET
              - generic [ref=e329]:
                - link "/products" [ref=e331]:
                  - /url: "#/Products/get_products"
                - generic [ref=e332]: Listar todos los productos
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e335]
            - button "get /products" [ref=e338]
          - generic [ref=e343] [cursor=pointer]:
            - button "POST /products Crear un nuevo producto (solo admin)" [ref=e344]:
              - generic [ref=e345]: POST
              - generic [ref=e346]:
                - link "/products" [ref=e348]:
                  - /url: "#/Products/post_products"
                - generic [ref=e349]: Crear un nuevo producto (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e352]
            - button "post /products" [ref=e355]
          - generic [ref=e360] [cursor=pointer]:
            - 'button "GET /products/{id} Obtener un producto por ID" [ref=e361]':
              - generic [ref=e362]: GET
              - generic [ref=e363]:
                - 'link "/products/{id}" [ref=e365]':
                  - /url: "#/Products/get_products__id_"
                - generic [ref=e367]: Obtener un producto por ID
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e370]
            - 'button "get /products/{id}" [ref=e373]'
          - generic [ref=e378] [cursor=pointer]:
            - 'button "PUT /products/{id} Actualizar un producto (solo admin)" [ref=e379]':
              - generic [ref=e380]: PUT
              - generic [ref=e381]:
                - 'link "/products/{id}" [ref=e383]':
                  - /url: "#/Products/put_products__id_"
                - generic [ref=e385]: Actualizar un producto (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e388]
            - 'button "put /products/{id}" [ref=e391]'
          - generic [ref=e396] [cursor=pointer]:
            - 'button "DELETE /products/{id} Eliminar un producto (solo admin)" [ref=e397]':
              - generic [ref=e398]: DELETE
              - generic [ref=e399]:
                - 'link "/products/{id}" [ref=e401]':
                  - /url: "#/Products/delete_products__id_"
                - generic [ref=e403]: Eliminar un producto (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e406]
            - 'button "delete /products/{id}" [ref=e409]'
      - generic [ref=e413]:
        - heading [level=3] [ref=e414] [cursor=pointer]:
          - link "reservations" [ref=e415]:
            - /url: "#/reservations"
          - button "Collapse operation" [expanded] [ref=e416]
        - generic [ref=e420]:
          - generic [ref=e423] [cursor=pointer]:
            - button "GET /reservations Listar todas las reservas" [ref=e424]:
              - generic [ref=e425]: GET
              - generic [ref=e426]:
                - link "/reservations" [ref=e428]:
                  - /url: "#/reservations/get_reservations"
                - generic [ref=e429]: Listar todas las reservas
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e432]
            - button "get /reservations" [ref=e435]
          - generic [ref=e440] [cursor=pointer]:
            - button "POST /reservations Crear una nueva reserva" [ref=e441]:
              - generic [ref=e442]: POST
              - generic [ref=e443]:
                - link "/reservations" [ref=e445]:
                  - /url: "#/reservations/post_reservations"
                - generic [ref=e446]: Crear una nueva reserva
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e449]
            - button "post /reservations" [ref=e452]
          - generic [ref=e457] [cursor=pointer]:
            - 'button "GET /reservations/{id} Obtener una reserva por ID" [ref=e458]':
              - generic [ref=e459]: GET
              - generic [ref=e460]:
                - 'link "/reservations/{id}" [ref=e462]':
                  - /url: "#/reservations/get_reservations__id_"
                - generic [ref=e464]: Obtener una reserva por ID
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e467]
            - 'button "get /reservations/{id}" [ref=e470]'
          - generic [ref=e475] [cursor=pointer]:
            - 'button "PUT /reservations/{id} Actualizar una reserva" [ref=e476]':
              - generic [ref=e477]: PUT
              - generic [ref=e478]:
                - 'link "/reservations/{id}" [ref=e480]':
                  - /url: "#/reservations/put_reservations__id_"
                - generic [ref=e482]: Actualizar una reserva
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e485]
            - 'button "put /reservations/{id}" [ref=e488]'
          - generic [ref=e493] [cursor=pointer]:
            - 'button "DELETE /reservations/{id} Cancelar una reserva" [ref=e494]':
              - generic [ref=e495]: DELETE
              - generic [ref=e496]:
                - 'link "/reservations/{id}" [ref=e498]':
                  - /url: "#/reservations/delete_reservations__id_"
                - generic [ref=e500]: Cancelar una reserva
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e503]
            - 'button "delete /reservations/{id}" [ref=e506]'
      - generic [ref=e510]:
        - heading [level=3] [ref=e511] [cursor=pointer]:
          - link "restaurants" [ref=e512]:
            - /url: "#/restaurants"
          - button "Collapse operation" [expanded] [ref=e513]
        - generic [ref=e517]:
          - generic [ref=e520] [cursor=pointer]:
            - button "GET /restaurants Listar restaurantes disponibles" [ref=e521]:
              - generic [ref=e522]: GET
              - generic [ref=e523]:
                - link "/restaurants" [ref=e525]:
                  - /url: "#/restaurants/get_restaurants"
                - generic [ref=e526]: Listar restaurantes disponibles
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e529]
            - button "get /restaurants" [ref=e532]
          - generic [ref=e537] [cursor=pointer]:
            - button "POST /restaurants Registrar un restaurante (solo admin)" [ref=e538]:
              - generic [ref=e539]: POST
              - generic [ref=e540]:
                - link "/restaurants" [ref=e542]:
                  - /url: "#/restaurants/post_restaurants"
                - generic [ref=e543]: Registrar un restaurante (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e546]
            - button "post /restaurants" [ref=e549]
          - generic [ref=e554] [cursor=pointer]:
            - 'button "GET /restaurants/{id} Obtener un restaurante por ID" [ref=e555]':
              - generic [ref=e556]: GET
              - generic [ref=e557]:
                - 'link "/restaurants/{id}" [ref=e559]':
                  - /url: "#/restaurants/get_restaurants__id_"
                - generic [ref=e561]: Obtener un restaurante por ID
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e564]
            - 'button "get /restaurants/{id}" [ref=e567]'
          - generic [ref=e572] [cursor=pointer]:
            - 'button "PUT /restaurants/{id} Actualizar un restaurante (solo admin)" [ref=e573]':
              - generic [ref=e574]: PUT
              - generic [ref=e575]:
                - 'link "/restaurants/{id}" [ref=e577]':
                  - /url: "#/restaurants/put_restaurants__id_"
                - generic [ref=e579]: Actualizar un restaurante (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e582]
            - 'button "put /restaurants/{id}" [ref=e585]'
          - generic [ref=e590] [cursor=pointer]:
            - 'button "DELETE /restaurants/{id} Eliminar un restaurante (solo admin)" [ref=e591]':
              - generic [ref=e592]: DELETE
              - generic [ref=e593]:
                - 'link "/restaurants/{id}" [ref=e595]':
                  - /url: "#/restaurants/delete_restaurants__id_"
                - generic [ref=e597]: Eliminar un restaurante (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e600]
            - 'button "delete /restaurants/{id}" [ref=e603]'
      - generic [ref=e607]:
        - heading [level=3] [ref=e608] [cursor=pointer]:
          - link "users" [ref=e609]:
            - /url: "#/users"
          - button "Collapse operation" [expanded] [ref=e610]
        - generic [ref=e614]:
          - generic [ref=e617] [cursor=pointer]:
            - button "GET /users Listar todos los usuarios (solo admin)" [ref=e618]:
              - generic [ref=e619]: GET
              - generic [ref=e620]:
                - link "/users" [ref=e622]:
                  - /url: "#/users/get_users"
                - generic [ref=e623]: Listar todos los usuarios (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e626]
            - button "get /users" [ref=e629]
          - generic [ref=e634] [cursor=pointer]:
            - button "GET /users/me Obtener detalles del usuario autenticado" [ref=e635]:
              - generic [ref=e636]: GET
              - generic [ref=e637]:
                - link "/users/me" [ref=e639]:
                  - /url: "#/users/get_users_me"
                - generic [ref=e641]: Obtener detalles del usuario autenticado
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e644]
            - button "get /users/me" [ref=e647]
          - generic [ref=e652] [cursor=pointer]:
            - 'button "PUT /users/{id} Actualizar información de un usuario" [ref=e653]':
              - generic [ref=e654]: PUT
              - generic [ref=e655]:
                - 'link "/users/{id}" [ref=e657]':
                  - /url: "#/users/put_users__id_"
                - generic [ref=e659]: Actualizar información de un usuario
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e662]
            - 'button "put /users/{id}" [ref=e665]'
          - generic [ref=e670] [cursor=pointer]:
            - 'button "DELETE /users/{id} Eliminar un usuario (solo admin)" [ref=e671]':
              - generic [ref=e672]: DELETE
              - generic [ref=e673]:
                - 'link "/users/{id}" [ref=e675]':
                  - /url: "#/users/delete_users__id_"
                - generic [ref=e677]: Eliminar un usuario (solo admin)
            - generic "Copy to clipboard"
            - button "authorization button unlocked" [ref=e680]
            - 'button "delete /users/{id}" [ref=e683]'
```

# Test source

```ts
  51  | test.describe("RF-07 y RF-08 | Flujos de punta a punta", () => {
  52  | 
  53  |     test("CP-AF-RF07-01 (camino feliz): reservar, consultar, modificar y cancelar como propietario", async ({ request }) => {
  54  |         const cabeceras = { Authorization: `Bearer ${tokenUsuario}` }
  55  | 
  56  |         const creacion = await request.post(`${BASE}/api/reservations`, {
  57  |             headers: cabeceras,
  58  |             data: { restaurantId: String(restauranteId), partySize: 2, reservationDate: FECHA, notes: "reserva sintetica e2e" }
  59  |         })
  60  |         expect(creacion.status()).toBe(201)
  61  |         const id = idDe(await creacion.json())
  62  | 
  63  |         const consulta = await request.get(`${BASE}/api/reservations/${id}`, { headers: cabeceras })
  64  |         expect(consulta.status()).toBe(200)
  65  | 
  66  |         const modificacion = await request.put(`${BASE}/api/reservations/${id}`, {
  67  |             headers: cabeceras,
  68  |             data: { partySize: 5, reservationDate: FECHA, notes: "reserva sintetica e2e" }
  69  |         })
  70  |         expect(modificacion.status(), "el propietario debe poder modificar su reservacion").toBe(200)
  71  | 
  72  |         const cancelacion = await request.delete(`${BASE}/api/reservations/${id}`, { headers: cabeceras })
  73  |         expect(cancelacion.status(), "el propietario debe poder cancelar su reservacion").toBe(200)
  74  |     })
  75  | 
  76  |     test("CP-AF-RF07-17 (negativo): sin token, modificar o cancelar una reservacion responde 401", async ({ request }) => {
  77  |         const creacion = await request.post(`${BASE}/api/reservations`, {
  78  |             headers: { Authorization: `Bearer ${tokenUsuario}` },
  79  |             data: { restaurantId: String(restauranteId), partySize: 2, reservationDate: FECHA }
  80  |         })
  81  |         const id = idDe(await creacion.json())
  82  | 
  83  |         const sinToken = await request.put(`${BASE}/api/reservations/${id}`, { data: { partySize: 3 } })
  84  |         expect(sinToken.status()).toBe(401)
  85  | 
  86  |         const borradoSinToken = await request.delete(`${BASE}/api/reservations/${id}`)
  87  |         expect(borradoSinToken.status()).toBe(401)
  88  |     })
  89  | 
  90  |     test("CP-AF-RF08-14 (camino feliz): crear un pedido, consultarlo y cambiar su estado", async ({ request }) => {
  91  |         const cabeceras = { Authorization: `Bearer ${tokenUsuario}` }
  92  | 
  93  |         const creacion = await request.post(`${BASE}/api/orders`, {
  94  |             headers: cabeceras,
  95  |             data: {
  96  |                 restaurantId: String(restauranteId),
  97  |                 pickup: false,
  98  |                 items: [{ menuId: String(menuId), productId: String(productoId), quantity: 3 }]
  99  |             }
  100 |         })
  101 |         expect(creacion.status()).toBe(201)
  102 |         const pedido = await creacion.json()
  103 |         const id = idDe(pedido)
  104 |         expect(Number(pedido.total)).toBeGreaterThan(0)
  105 | 
  106 |         const consulta = await request.get(`${BASE}/api/orders/${id}`, { headers: cabeceras })
  107 |         expect(consulta.status()).toBe(200)
  108 | 
  109 |         const actualizacion = await request.put(`${BASE}/api/orders/${id}`, {
  110 |             headers: { Authorization: `Bearer ${tokenAdmin}` },
  111 |             data: { status: "confirmed" }
  112 |         })
  113 |         expect(actualizacion.status()).toBe(200)
  114 |         const despues = await (await request.get(`${BASE}/api/orders/${id}`, { headers: cabeceras })).json()
  115 |         expect(despues.status).toBe("confirmed")
  116 |     })
  117 | 
  118 |     test("CP-AF-RF08-15 (negativo): un pedido sin items se rechaza con 400 y sin token con 401", async ({ request }) => {
  119 |         const sinItems = await request.post(`${BASE}/api/orders`, {
  120 |             headers: { Authorization: `Bearer ${tokenUsuario}` },
  121 |             data: { restaurantId: String(restauranteId), items: [] }
  122 |         })
  123 |         expect(sinItems.status()).toBe(400)
  124 | 
  125 |         const sinToken = await request.post(`${BASE}/api/orders`, {
  126 |             data: { restaurantId: String(restauranteId), items: [{ productId: String(productoId), quantity: 1 }] }
  127 |         })
  128 |         expect(sinToken.status()).toBe(401)
  129 |     })
  130 | 
  131 |     test("CP-FLX-RNF05-16 (frontera): el sistema debe exigir el cuerpo del pedido que documenta Swagger", async ({ page, request }) => {
  132 |         // La pantalla de Swagger es la unica especificacion escrita del contrato de la API.
  133 |         await page.goto(`${BASE}/api/docs/`, { waitUntil: "domcontentloaded" })
  134 |         await expect(page.locator("#swagger-ui")).toBeVisible()
  135 | 
  136 |         // swagger-ui-express inyecta la especificacion en swagger-ui-init.js.
  137 |         const texto = await (await request.get(`${BASE}/api/docs/swagger-ui-init.js`)).text()
  138 |         const bruto = /"swaggerDoc":\s*(\{[\s\S]*?\}),\n\s*"customOptions"/.exec(texto)
  139 |         expect(bruto, "no se pudo leer la especificacion servida por Swagger").not.toBeNull()
  140 |         const especificacion = JSON.parse(bruto[1])
  141 | 
  142 |         const item = especificacion.paths["/orders"].post
  143 |             .requestBody.content["application/json"].schema.properties.items.items
  144 |         expect(item.required).toEqual(expect.arrayContaining(["menuId", "productId", "quantity"]))
  145 | 
  146 |         // Si la documentacion declara menuId obligatorio, omitirlo debe ser un 400.
  147 |         const sinMenuId = await request.post(`${BASE}/api/orders`, {
  148 |             headers: { Authorization: `Bearer ${tokenUsuario}` },
  149 |             data: { restaurantId: String(restauranteId), items: [{ productId: String(productoId), quantity: 1 }] }
  150 |         })
> 151 |         expect(sinMenuId.status(), "omitir un campo obligatorio del cuerpo documentado debe responder 400").toBe(400)
      |                                                                                                             ^ Error: omitir un campo obligatorio del cuerpo documentado debe responder 400
  152 |     })
  153 | })
  154 | 
```