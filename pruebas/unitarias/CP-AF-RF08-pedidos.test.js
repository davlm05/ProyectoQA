/**
 * @fileoverview RF-08: creacion de pedidos con al menos un item.
 */

const { SUT, crearPoolFalso, crearRes } = require("../helpers/sut")

const RUTA_PG = SUT.dao("postgres", "OrderPostgresDAO.js")
const RUTA_MONGO = SUT.dao("mongo", "OrderMongoDAO.js")
const ID_REST = "6b0b55d166ee66031595a862"
const ID_MENU = "6b0b55d166ee66031595a863"

function cargarService(dobleDao) {
    jest.resetModules()
    jest.doMock(SUT.daoFactory, () => ({
        getOrderDAO: () => dobleDao,
        getUserDAO: () => ({}),
        getReservationDAO: () => ({}),
        getProductDAO: () => ({}),
        getMenuDAO: () => ({}),
        getRestaurantDAO: () => ({})
    }))
    return require(SUT.orderService)
}

function cargarPg(filas) {
    jest.resetModules()
    const { pool, consultas } = crearPoolFalso(filas)
    jest.doMock(SUT.dbConfig, () => pool)
    const DAO = require(RUTA_PG)
    return { dao: new DAO(), consultas }
}

function cargarMongo(restaurante) {
    jest.resetModules()
    const docs = { insertados: [] }
    const coleccionOrdenes = {
        insertOne: jest.fn(async (doc) => { docs.insertados.push(doc); return { insertedId: "o1" } }),
        findOne: jest.fn(async () => ({ _id: "o1", ...docs.insertados[0] }))
    }
    // El doble respeta el filtro, como lo haria MongoDB: si el menu o el producto del
    // filtro no coinciden con el catalogo, no devuelve documento.
    const coleccionRestaurantes = {
        findOne: jest.fn(async (filtro) => {
            const menuPedido = filtro["menus._id"] ? String(filtro["menus._id"]) : null
            const productoPedido = filtro["menus.products.product_id"]
            const menu = restaurante.menus.find(m => String(m._id) === menuPedido)
            if (!menu) return null
            if (productoPedido && !menu.products.some(p => p.product_id === productoPedido)) return null
            return { ...restaurante, menus: [menu] }
        })
    }
    jest.doMock(SUT.dbConfig, () => async () => ({
        collection: (nombre) => (nombre === "orders" ? coleccionOrdenes : coleccionRestaurantes)
    }))
    const DAO = require(RUTA_MONGO)
    return { dao: new DAO(), docs }
}

describe("RF-08 | Creacion de pedidos", () => {

    it("CP-AF-RF08-02: un pedido con la lista de items vacia se rechaza con 400", async () => {
        const dao = { create: jest.fn() }
        const service = cargarService(dao)

        await expect(service.create({ userId: 1, restaurantId: 2, items: [] })).rejects.toMatchObject({
            statusCode: 400,
            message: "Order must have at least one item"
        })
        expect(dao.create).not.toHaveBeenCalled()
    })

    it("CP-AF-RF08-03: un pedido sin el campo items se rechaza con 400 y no llega al DAO", async () => {
        const dao = { create: jest.fn() }
        const service = cargarService(dao)

        await expect(service.create({ userId: 1, restaurantId: 2 })).rejects.toMatchObject({ statusCode: 400 })
        expect(dao.create).not.toHaveBeenCalled()
    })

    it("CP-AF-RF08-01 (camino feliz): con un item valido el pedido se crea y el total es precio por cantidad", async () => {
        const { dao, consultas } = cargarPg([
            [],
            [{ price: 1250 }],
            [{ id: 31, total: 2500, status: "pending" }],
            [{ price: 1250 }],
            [],
            []
        ])

        const orden = await dao.create({
            userId: 11,
            restaurantId: 3,
            items: [{ productId: 5, quantity: 2 }]
        })

        const insercion = consultas.find(c => /INSERT INTO orders/.test(c.texto))
        expect(insercion.valores[4]).toBe(2500)
        expect(orden).toMatchObject({ id: 31 })
        expect(consultas.some(c => c.texto === "COMMIT")).toBe(true)
    })

    it.failing(
        "CP-AF-RF08-04 (negativo): un producto inexistente debe producir un error de cliente (400 o 404), no un error no controlado",
        async () => {
            const { dao } = cargarPg([[], [], []])

            await expect(
                dao.create({ userId: 11, restaurantId: 3, items: [{ productId: 999999, quantity: 1 }] })
            ).rejects.toMatchObject({ statusCode: expect.any(Number) })
        }
    )

    it.failing(
        "CP-AF-RF08-05 (frontera): una cantidad de 0 o negativa debe rechazarse antes de crear el pedido",
        async () => {
            const dao = { create: jest.fn(async (d) => ({ id: 1, ...d })) }
            const service = cargarService(dao)

            await expect(
                service.create({ userId: 1, restaurantId: 2, items: [{ productId: 5, quantity: 0 }] })
            ).rejects.toMatchObject({ statusCode: 400 })
            expect(dao.create).not.toHaveBeenCalled()
        }
    )

    it("y el total que resulta de una cantidad negativa es negativo: el pedido queda con un total invalido", async () => {
        const { dao, consultas } = cargarPg([
            [], [{ price: 1250 }], [{ id: 32, total: -3750 }], [{ price: 1250 }], [], []
        ])

        await dao.create({ userId: 11, restaurantId: 3, items: [{ productId: 5, quantity: -3 }] })

        const insercion = consultas.find(c => /INSERT INTO orders/.test(c.texto))
        expect(insercion.valores[4]).toBe(-3750)
    })

    it.failing(
        "CP-AF-RF08-06 (frontera): el mismo cuerpo de peticion debe crear el pedido en los dos motores (RNF-05)",
        async () => {
            const { dao } = cargarMongo({
                _id: ID_REST,
                menus: [{ _id: ID_MENU, products: [{ product_id: "p1", name: "pizza sintetica", price: 1250 }] }]
            })

            await expect(
                dao.create({ userId: "6b0b7642fbe96ffe106d3c9f", restaurantId: ID_REST, items: [{ productId: "p1", quantity: 2 }] })
            ).resolves.toMatchObject({ total: 2500 })
        }
    )

    it("CP-AF-RF08-07 (camino feliz): en MongoDB, con menuId en cada item, el pedido se crea con total y items enriquecidos", async () => {
        const { dao, docs } = cargarMongo({
            _id: ID_REST,
            menus: [{ _id: ID_MENU, products: [{ product_id: "p1", name: "pizza sintetica", price: 1250 }] }]
        })

        const orden = await dao.create({
            userId: "6b0b7642fbe96ffe106d3c9f",
            restaurantId: ID_REST,
            items: [{ menuId: ID_MENU, productId: "p1", quantity: 2 }]
        })

        expect(orden.total).toBe(2500)
        expect(docs.insertados[0].status).toBe("pending")
        expect(docs.insertados[0].items[0]).toMatchObject({ product_id: "p1", quantity: 2, unit_price: 1250 })
    })

    it.failing(
        "CP-AF-RF08-08 (frontera): la respuesta de creacion debe incluir los items en los dos motores",
        async () => {
            const { dao } = cargarPg([
                [], [{ price: 1250 }], [{ id: 33, total: 1250 }], [{ price: 1250 }], [], []
            ])

            const orden = await dao.create({
                userId: 11, restaurantId: 3, items: [{ productId: 5, quantity: 1 }]
            })

            expect(orden.items).toBeDefined()
        }
    )

    it("CP-AF-RF08-09 (negativo): la validacion del minimo de items esta duplicada en el controlador y en el service", async () => {
        jest.resetModules()
        const servicio = { create: jest.fn() }
        jest.doMock(SUT.orderService, () => servicio)
        const controller = require(SUT.ordersController)

        const res = crearRes()
        const next = jest.fn()
        await controller.createOrder({ body: { restaurantId: 2, items: [] }, user: { id: 1 } }, res, next)

        expect(servicio.create).not.toHaveBeenCalled()
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }))
    })
})
