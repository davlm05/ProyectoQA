/**
 * @fileoverview RF-07: modificacion y cancelacion de reservaciones solo por su propietario.
 */

const { SUT } = require("../helpers/sut")

/** Carga el service del SUT con un doble del DAO de reservaciones. */
function cargarService(dobleDao) {
    jest.resetModules()
    jest.doMock(SUT.daoFactory, () => ({
        getReservationDAO: () => dobleDao,
        getUserDAO: () => ({}),
        getOrderDAO: () => ({}),
        getProductDAO: () => ({}),
        getMenuDAO: () => ({}),
        getRestaurantDAO: () => ({})
    }))
    return require(SUT.reservationService)
}

describe("RF-07 | Propiedad de la reservacion al modificar y cancelar", () => {

    it("CP-AF-RF07-02: una persona distinta del propietario no puede modificar la reservacion", async () => {
        const dao = {
            getById: jest.fn(async () => ({ id: 7, user_id: 11, party_size: 2 })),
            update: jest.fn(async () => ({ id: 7 })),
            cancel: jest.fn(async () => ({ id: 7 }))
        }
        const service = cargarService(dao)

        await expect(service.update(7, { partySize: 4 }, 99)).rejects.toMatchObject({
            statusCode: 403,
            message: "You can only update your own reservations"
        })
        expect(dao.update).not.toHaveBeenCalled()
    })

    it("CP-AF-RF07-03: una persona distinta del propietario no puede cancelar la reservacion", async () => {
        const dao = {
            getById: jest.fn(async () => ({ id: 7, user_id: 11, status: "active" })),
            cancel: jest.fn(async () => ({ id: 7, status: "cancelled" }))
        }
        const service = cargarService(dao)

        await expect(service.cancel(7, 99)).rejects.toMatchObject({
            statusCode: 403,
            message: "You can only cancel your own reservations"
        })
        expect(dao.cancel).not.toHaveBeenCalled()
    })

    it("CP-AF-RF07-04: el propietario si puede modificar y cancelar su reservacion", async () => {
        const dao = {
            getById: jest.fn(async () => ({ id: 7, user_id: 11, party_size: 2, status: "active" })),
            update: jest.fn(async () => ({ id: 7, party_size: 4 })),
            cancel: jest.fn(async () => ({ id: 7, status: "cancelled" }))
        }
        const service = cargarService(dao)

        await expect(service.update(7, { partySize: 4 }, 11)).resolves.toMatchObject({ party_size: 4 })
        await expect(service.cancel(7, 11)).resolves.toMatchObject({ status: "cancelled" })
    })

    it("CP-AF-RF07-05: una reservacion inexistente responde 404 y no 403", async () => {
        const dao = { getById: jest.fn(async () => null), update: jest.fn(), cancel: jest.fn() }
        const service = cargarService(dao)

        await expect(service.update("inexistente", { partySize: 4 }, 11)).rejects.toMatchObject({
            statusCode: 404,
            message: "Reservation not found"
        })
        await expect(service.cancel("inexistente", 11)).rejects.toMatchObject({ statusCode: 404 })
    })

    it.failing(
        "CP-AF-RF07-06 (frontera): la verificacion de propiedad debe reconocer al propietario cuando el identificador no es una cadena primitiva",
        async () => {
            // Con DB_TYPE=mongo el DAO devuelve user_id como ObjectId y el identificador del
            // usuario autenticado tambien es un ObjectId: son el mismo usuario, pero !== los
            // considera distintos porque compara referencias y no valor.
            const { ObjectId } = require("mongodb")
            const idUsuario = new ObjectId("6b0b7642fbe96ffe106d3c9f")
            const mismoUsuario = new ObjectId("6b0b7642fbe96ffe106d3c9f")

            const dao = {
                getById: jest.fn(async () => ({ _id: "r1", user_id: idUsuario, status: "active" })),
                update: jest.fn(async () => ({ _id: "r1", party_size: 4 })),
                cancel: jest.fn(async () => ({ _id: "r1", status: "cancelled" }))
            }
            const service = cargarService(dao)

            await expect(service.update("r1", { partySize: 4 }, mismoUsuario)).resolves.toBeTruthy()
            expect(dao.update).toHaveBeenCalledTimes(1)
        }
    )
})
