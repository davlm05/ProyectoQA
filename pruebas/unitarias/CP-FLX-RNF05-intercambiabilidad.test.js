/**
 * @fileoverview RNF-05: cambio entre PostgreSQL y MongoDB mediante una variable de
 */

const fs = require("fs")
const path = require("path")
const { SUT, crearRes } = require("../helpers/sut")

const ORIGINAL = process.env.DB_TYPE

function cargarFactory(motor) {
    jest.resetModules()
    process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017"
    process.env.MONGO_DB_NAME = process.env.MONGO_DB_NAME || "restaurant"
    if (motor === undefined) delete process.env.DB_TYPE
    else process.env.DB_TYPE = motor
    return require(SUT.daoFactory)
}

const GETTERS = [
    ["getUserDAO", "User"],
    ["getRestaurantDAO", "Restaurant"],
    ["getMenuDAO", "Menu"],
    ["getProductDAO", "Product"],
    ["getOrderDAO", "Order"],
    ["getReservationDAO", "Reservation"]
]

afterAll(() => {
    if (ORIGINAL === undefined) delete process.env.DB_TYPE
    else process.env.DB_TYPE = ORIGINAL
})

describe("RNF-05 | Intercambiabilidad del motor de persistencia", () => {

    it("CP-FLX-RNF05-01 (camino feliz): con DB_TYPE=postgres la fabrica entrega las seis implementaciones de PostgreSQL", () => {
        const factory = cargarFactory("postgres")
        for (const [getter, recurso] of GETTERS) {
            const dao = factory[getter]()
            expect(dao.constructor.name).toBe(`${recurso}PostgresDAO`)
        }
    })

    it("CP-FLX-RNF05-02 (camino feliz): con DB_TYPE=mongo la fabrica entrega las seis implementaciones de MongoDB", () => {
        const factory = cargarFactory("mongo")
        for (const [getter, recurso] of GETTERS) {
            const dao = factory[getter]()
            expect(dao.constructor.name).toBe(`${recurso}MongoDAO`)
        }
    })

    it("CP-FLX-RNF05-03 (negativo): un motor no soportado falla de inmediato y con un mensaje explicito", () => {
        const factory = cargarFactory("mysql")
        for (const [getter] of GETTERS) {
            expect(() => factory[getter]()).toThrow("Unsupported database type")
        }
    })

    it("CP-FLX-RNF05-04 (frontera): sin DB_TYPE la fabrica usa el valor por defecto documentado en el README del sistema", () => {
        const factory = cargarFactory(undefined)
        expect(factory.getUserDAO().constructor.name).toBe("UserPostgresDAO")
    })

    it("CP-FLX-RNF05-05 (frontera): las seis implementaciones cumplen la interfaz que declaran", () => {
        const faltantes = []
        for (const motor of ["postgres", "mongo"]) {
            const factory = cargarFactory(motor)
            for (const [getter, recurso] of GETTERS) {
                const dao = factory[getter]()
                const Interfaz = require(path.join(SUT.apiSrc, "dao", "interfaces", `I${recurso}DAO.js`))
                const metodos = Object.getOwnPropertyNames(Interfaz.prototype).filter(m => m !== "constructor")
                for (const metodo of metodos) {
                    if (typeof dao[metodo] !== "function") faltantes.push(`${motor}/${recurso}.${metodo}`)
                }
            }
        }
        expect(faltantes).toEqual([])
    })

    it("CP-FLX-RNF05-06 (frontera): la logica de negocio no contiene condiciones especificas de un motor", () => {
        const prohibido = /\b(DB_TYPE|ObjectId|require\(["']mongodb["']\)|require\(["']pg["']\)|\$set|SELECT\s)/
        const hallazgos = []
        for (const carpeta of ["services", "controllers"]) {
            const dir = path.join(SUT.apiSrc, carpeta)
            for (const archivo of fs.readdirSync(dir)) {
                const texto = fs.readFileSync(path.join(dir, archivo), "utf8")
                texto.split("\n").forEach((linea, i) => {
                    if (prohibido.test(linea) && !linea.trim().startsWith("*")) {
                        hallazgos.push(`${carpeta}/${archivo}:${i + 1}`)
                    }
                })
            }
        }
        expect(hallazgos).toEqual([])
    })

    it.failing(
        "CP-FLX-RNF05-11 (frontera): la identidad del usuario autenticado debe quedar disponible con los dos motores",
        async () => {
            jest.resetModules()
            const usuarioMongo = { _id: "6b0b7642fbe96ffe106d3c9f", keycloak_id: "kc-1", name: "qa_user_sintetico" }
            jest.doMock(SUT.userService, () => ({ findOrCreateUser: async () => usuarioMongo }))
            const attachUser = require(SUT.attachUser)

            const req = { kauth: { grant: { access_token: { content: { sub: "kc-1", email: "qa@qa.local", preferred_username: "qa_user_sintetico" } } } } }
            const next = jest.fn()
            await attachUser(req, crearRes(), next)

            expect(next).toHaveBeenCalledWith()
            expect(req.user.dbId).toBeDefined()
        }
    )

    it("con DB_TYPE=postgres el mismo middleware si deja la identidad disponible", async () => {
        jest.resetModules()
        const usuarioPg = { id: 11, keycloak_id: "kc-1", name: "qa_user_sintetico" }
        jest.doMock(SUT.userService, () => ({ findOrCreateUser: async () => usuarioPg }))
        const attachUser = require(SUT.attachUser)

        const req = { kauth: { grant: { access_token: { content: { sub: "kc-1", email: "qa@qa.local", preferred_username: "qa_user_sintetico" } } } } }
        const next = jest.fn()
        await attachUser(req, crearRes(), next)

        expect(req.user.dbId).toBe(11)
    })

    it.failing(
        "CP-FLX-RNF05-12 (frontera): el controlador debe usar la misma identidad al crear y al verificar la propiedad",
        async () => {
            jest.resetModules()
            const servicio = { create: jest.fn(async (d) => ({ _id: "r1", ...d })) }
            jest.doMock(SUT.reservationService, () => servicio)
            const controller = require(SUT.reservationsController)

            const req = {
                body: { restaurantId: "rest-1", partySize: 2, reservationDate: "2026-12-20T19:00:00Z" },
                user: { id: "kc-sub-uuid", dbId: 11 }
            }
            await controller.createReservation(req, crearRes(), jest.fn())

            expect(servicio.create.mock.calls[0][0].userId).toBe(11)
        }
    )
})
