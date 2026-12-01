/**
 * @fileoverview RF-07 y RNF-05: comportamiento de la modificacion y la cancelacion de
 */

const { SUT, crearPoolFalso, crearColeccionFalsa } = require("../helpers/sut")

const RUTA_PG = SUT.dao("postgres", "ReservationPostgresDAO.js")
const RUTA_MONGO = SUT.dao("mongo", "ReservationMongoDAO.js")
const ID_MONGO = "6b0caee83a887eaf431977af"

function cargarPg(filas) {
    jest.resetModules()
    const { pool, consultas } = crearPoolFalso(filas)
    jest.doMock(SUT.dbConfig, () => pool)
    const DAO = require(RUTA_PG)
    return { dao: new DAO(), consultas, pool }
}

function cargarMongo(respuestas) {
    jest.resetModules()
    const { coleccion, llamadas } = crearColeccionFalsa(respuestas)
    jest.doMock(SUT.dbConfig, () => async () => ({ collection: () => coleccion }))
    const DAO = require(RUTA_MONGO)
    return { dao: new DAO(), llamadas, coleccion }
}

describe("RF-07 y RNF-05 | Actualizacion y cancelacion por motor", () => {

    it.failing(
        "CP-AF-RF07-07 (frontera): una actualizacion parcial debe conservar los campos no enviados en PostgreSQL",
        async () => {
            const { dao, consultas } = cargarPg([
                [{ id: 7, party_size: 6, reservation_date: "2026-12-20T19:00:00.000Z", notes: "sin cambios" }]
            ])

            await dao.update(7, { partySize: 6 })

            // Se espera que la sentencia no escriba los campos ausentes del cuerpo.
            const valores = consultas[0].valores
            expect(valores).not.toContain(undefined)
            expect(valores).not.toContain(null)
        }
    )

    it("en MongoDB la misma actualizacion parcial si conserva los campos no enviados", async () => {
        const { dao, llamadas } = cargarMongo({ findOneAndUpdate: { _id: ID_MONGO, party_size: 6 } })

        await dao.update(ID_MONGO, { partySize: 6 })

        expect(llamadas.findOneAndUpdate[0].cambio).toEqual({ $set: { party_size: 6 } })
    })

    it.failing(
        "CP-AF-RF07-08 (frontera): una reservacion cancelada no debe seguir apareciendo en el listado",
        async () => {
            // El valor que escribe cancel() debe ser el mismo que excluye getAll().
            const cancelacion = cargarPg([[{ id: 7, status: "cancelled" }]])
            await cancelacion.dao.cancel(7)
            const sentenciaCancel = cancelacion.consultas[0].texto

            const listado = cargarPg([[]])
            await listado.dao.getAll()
            const sentenciaGetAll = listado.consultas[0].texto

            const escrito = /status\s*=\s*'([a-z]+)'/.exec(sentenciaCancel)[1]
            const excluido = /status\s*!=\s*'([a-z]+)'/.exec(sentenciaGetAll)[1]

            expect(escrito).toBe(excluido)
        }
    )

    it.failing(
        "CP-AF-RF07-09 (frontera): en MongoDB el listado tampoco excluye las reservaciones canceladas",
        async () => {
            const { dao, llamadas } = cargarMongo({ aggregate: [] })
            await dao.getAll()

            const etapas = llamadas.aggregate[0]
            const filtra = etapas.some(e => JSON.stringify(e).includes("status"))
            expect(filtra).toBe(true)
        }
    )

    it.failing(
        "CP-AF-RF07-10 (frontera): en MongoDB debe poderse fijar party_size = 0 y vaciar las notas",
        async () => {
            const { dao, llamadas } = cargarMongo({ findOneAndUpdate: { _id: ID_MONGO } })

            await dao.update(ID_MONGO, { partySize: 0, notes: "" })

            expect(llamadas.findOneAndUpdate[0].cambio).toEqual({ $set: { party_size: 0, notes: "" } })
        }
    )

    it("CP-FLX-RNF05-10 (frontera): el identificador de la reservacion se llama distinto en cada motor", async () => {
        const pg = cargarPg([[{ id: 7, user_id: 11, status: "active" }]])
        const filaPg = await pg.dao.getById(7)

        const mongo = cargarMongo({ aggregate: [{ _id: ID_MONGO, user_id: "u1", status: "active" }] })
        const docMongo = await mongo.dao.getById(ID_MONGO)

        // Evidencia de la divergencia de contrato: no es un fallo del caso, es su resultado.
        expect(Object.keys(filaPg)).toContain("id")
        expect(Object.keys(docMongo)).toContain("_id")
        expect(Object.keys(docMongo)).not.toContain("id")
    })
})
