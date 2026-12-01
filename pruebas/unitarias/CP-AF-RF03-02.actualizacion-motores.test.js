/**
 * @fileoverview CP-AF-RF03-02 (negativo) y CP-AF-RF03-04 (frontera).
 */

const path = require("path");
const { SUT } = require("../helpers/sut");

const RUTA_DAO_PG = path.join(
  SUT.apiSrc,
  "dao",
  "postgres",
  "RestaurantPostgresDAO.js",
);
const RUTA_DAO_MONGO = path.join(
  SUT.apiSrc,
  "dao",
  "mongo",
  "RestaurantMongoDAO.js",
);
const RUTA_DB_CONFIG = path.join(SUT.apiSrc, "config", "database.js");

describe("RF-03 | Equivalencia de PUT /restaurants/:id entre PostgreSQL y MongoDB", () => {
  it.failing(
    "CP-AF-RF03-02: en PostgreSQL, una actualizacion parcial debe conservar los campos no enviados",
    async () => {
      jest.resetModules();
      const pool = {
        query: jest.fn(async () => ({
          rows: [
            { id: 1, name: "Nuevo nombre", description: null, address: null },
          ],
        })),
      };
      jest.doMock(RUTA_DB_CONFIG, () => pool);
      const RestaurantPostgresDAO = require(RUTA_DAO_PG);
      const dao = new RestaurantPostgresDAO();

      await dao.update(1, { name: "Nuevo nombre" });

      const [sql, valores] = pool.query.mock.calls[0];

      expect(sql).not.toMatch(/description = /);
      expect(sql).not.toMatch(/address = /);
      expect(valores).toEqual(["Nuevo nombre", 1]);
    },
  );

  it("en MongoDB, la misma actualizacion parcial conserva los campos no enviados", async () => {
    jest.resetModules();
    const coleccion = {
      findOneAndUpdate: jest.fn(async () => ({
        _id: "507f1f77bcf86cd799439011",
        name: "Nuevo nombre",
      })),
    };
    jest.doMock(RUTA_DB_CONFIG, () => async () => ({
      collection: () => coleccion,
    }));
    const RestaurantMongoDAO = require(RUTA_DAO_MONGO);
    const dao = new RestaurantMongoDAO();

    await dao.update("507f1f77bcf86cd799439011", { name: "Nuevo nombre" });

    const [, actualizacion] = coleccion.findOneAndUpdate.mock.calls[0];

    expect(actualizacion).toEqual({ $set: { name: "Nuevo nombre" } });
    expect(actualizacion.$set).not.toHaveProperty("description");
    expect(actualizacion.$set).not.toHaveProperty("address");
  });

  it.failing(
    "CP-AF-RF03-04 (frontera): en MongoDB una cadena vacia debe vaciar el campo",
    async () => {
      jest.resetModules();
      const coleccion = {
        findOneAndUpdate: jest.fn(async () => ({
          _id: "507f1f77bcf86cd799439011",
        })),
      };
      jest.doMock(RUTA_DB_CONFIG, () => async () => ({
        collection: () => coleccion,
      }));
      const RestaurantMongoDAO = require(RUTA_DAO_MONGO);
      const dao = new RestaurantMongoDAO();

      await dao.update("507f1f77bcf86cd799439011", {
        name: "Hotel QA",
        description: "",
        address: "",
      });

      const [, actualizacion] = coleccion.findOneAndUpdate.mock.calls[0];

      expect(actualizacion).toEqual({
        $set: { name: "Hotel QA", description: "", address: "" },
      });
    },
  );

  it("en PostgreSQL la misma cadena vacia si se aplica: la divergencia es observable por el cliente", async () => {
    jest.resetModules();
    const pool = { query: jest.fn(async () => ({ rows: [{ id: 1 }] })) };
    jest.doMock(RUTA_DB_CONFIG, () => pool);
    const RestaurantPostgresDAO = require(RUTA_DAO_PG);
    const dao = new RestaurantPostgresDAO();

    await dao.update(1, { name: "Hotel QA", description: "", address: "" });

    const [, valores] = pool.query.mock.calls[0];
    expect(valores).toEqual(["Hotel QA", "", "", 1]);
  });

  it.failing(
    "CP-AF-RF03-09: el contrato de GET /restaurants debe ser el mismo en ambos motores",
    async () => {
      jest.resetModules();
      const filaPg = {
        id: 1,
        name: "Restaurante sintetico QA",
        description: "d",
        address: "a",
      };
      jest.doMock(RUTA_DB_CONFIG, () => ({
        query: jest.fn(async () => ({ rows: [filaPg] })),
      }));
      const RestaurantPostgresDAO = require(RUTA_DAO_PG);
      const desdePostgres = await new RestaurantPostgresDAO().getAll();

      jest.resetModules();
      const docMongo = {
        _id: "507f1f77bcf86cd799439011",
        name: "Restaurante sintetico QA",
        created_at: new Date(),
      };
      jest.doMock(RUTA_DB_CONFIG, () => async () => ({
        collection: () => ({
          find: () => ({ sort: () => ({ toArray: async () => [docMongo] }) }),
        }),
      }));
      const RestaurantMongoDAO = require(RUTA_DAO_MONGO);
      const desdeMongo = await new RestaurantMongoDAO().getAll();

      expect(desdePostgres[0]).toHaveProperty("id");
      expect(desdeMongo[0]).toHaveProperty("id");
    },
  );
});
