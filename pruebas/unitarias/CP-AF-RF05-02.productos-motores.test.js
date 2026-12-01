/**
 * @fileoverview CP-AF-RF05-02 (negativo), CP-AF-RF05-03 (frontera) y CP-AF-RF05-04 (negativo).
 */

const path = require("path");
const { SUT } = require("../helpers/sut");

const RUTA_DAO_PG = path.join(
  SUT.apiSrc,
  "dao",
  "postgres",
  "ProductPostgresDAO.js",
);
const RUTA_DAO_MONGO = path.join(
  SUT.apiSrc,
  "dao",
  "mongo",
  "ProductMongoDAO.js",
);
const RUTA_DB_CONFIG = path.join(SUT.apiSrc, "config", "database.js");
const RUTA_CONTROLLER = path.join(
  SUT.apiSrc,
  "controllers",
  "productController.js",
);
const RUTA_SERVICE = path.join(SUT.apiSrc, "services", "productService.js");

const MENU_INEXISTENTE = "507f1f77bcf86cd799439099";

describe("RF-05 | Creacion de productos y equivalencia entre motores", () => {
  it.failing(
    "CP-AF-RF05-02: en MongoDB, crear un producto en un menu inexistente debe fallar, no reportar exito",
    async () => {
      jest.resetModules();
      const coleccion = {
        updateOne: jest.fn(async () => ({ matchedCount: 0, modifiedCount: 0 })),
      };
      jest.doMock(RUTA_DB_CONFIG, () => async () => ({
        collection: () => coleccion,
      }));
      const ProductMongoDAO = require(RUTA_DAO_MONGO);
      const dao = new ProductMongoDAO();

      const creado = await dao.create({
        menuId: MENU_INEXISTENTE,
        name: "Producto sintetico QA",
        price: 1500,
      });

      expect(coleccion.updateOne).toHaveBeenCalledTimes(1);
      expect(creado).toBeFalsy();
    },
  );

  it("en PostgreSQL el mismo caso falla, pero como error no controlado (500) y no como 400 o 404", async () => {
    jest.resetModules();
    const errorFk = Object.assign(
      new Error(
        'insert or update on table "products" violates foreign key constraint "products_menu_id_fkey"',
      ),
      { code: "23503" },
    );
    jest.doMock(RUTA_DB_CONFIG, () => ({
      query: jest.fn(async () => {
        throw errorFk;
      }),
    }));
    const ProductPostgresDAO = require(RUTA_DAO_PG);
    const dao = new ProductPostgresDAO();

    await expect(
      dao.create({
        menuId: 999999,
        name: "Producto sintetico QA",
        price: 1500,
      }),
    ).rejects.toMatchObject({ code: "23503" });
  });

  it.failing(
    "CP-AF-RF05-03 (frontera): un precio negativo o no numerico debe rechazarse con 400",
    async () => {
      jest.resetModules();
      const servicio = {
        create: jest.fn(async (data) => ({ id: 1, ...data })),
      };
      jest.doMock(RUTA_SERVICE, () => servicio);
      const controller = require(RUTA_CONTROLLER);

      const resSinPrecio = {
        statusCode: 200,
        body: null,
        status(c) {
          this.statusCode = c;
          return this;
        },
        json(b) {
          this.body = b;
          return this;
        },
      };
      await controller.createProduct(
        { body: { menuId: 1, name: "Producto sintetico QA" } },
        resSinPrecio,
        jest.fn(),
      );
      expect(resSinPrecio.statusCode).toBe(400);
      expect(resSinPrecio.body).toEqual({
        error: "menuId, name and price are required",
      });
      expect(servicio.create).not.toHaveBeenCalled();

      const resNegativo = {
        statusCode: 200,
        body: null,
        status(c) {
          this.statusCode = c;
          return this;
        },
        json(b) {
          this.body = b;
          return this;
        },
      };
      await controller.createProduct(
        { body: { menuId: 1, name: "Producto sintetico QA", price: -1500 } },
        resNegativo,
        jest.fn(),
      );

      expect(resNegativo.statusCode).toBe(400);

      await controller.createProduct(
        {
          body: {
            menuId: 1,
            name: "Producto sintetico QA",
            price: "mil quinientos",
          },
        },
        {
          statusCode: 200,
          status() {
            return this;
          },
          json() {
            return this;
          },
        },
        jest.fn(),
      );
      expect(servicio.create).toHaveBeenCalledWith(
        expect.objectContaining({ price: "mil quinientos" }),
      );
    },
  );

  it.failing(
    "CP-AF-RF05-04: el contrato de GET /products debe ser el mismo en ambos motores",
    async () => {
      jest.resetModules();
      const filaPg = {
        id: 1,
        menu_id: 10,
        name: "Producto sintetico QA",
        description: null,
        price: "1500.00",
        is_available: true,
        menu_name: "Menu QA",
        restaurant_id: 5,
      };
      jest.doMock(RUTA_DB_CONFIG, () => ({
        query: jest.fn(async () => ({ rows: [filaPg] })),
      }));
      const ProductPostgresDAO = require(RUTA_DAO_PG);
      const desdePostgres = await new ProductPostgresDAO().getAll();

      jest.resetModules();
      const { ObjectId } = require(
        path.join(SUT.apiSrc, "..", "node_modules", "mongodb"),
      );
      const idMenu = new ObjectId();
      const docMongo = {
        _id: new ObjectId(),
        name: "Restaurante sintetico QA",
        menus: [
          {
            _id: idMenu,
            name: "Menu QA",
            products: [
              {
                product_id: "507f1f77bcf86cd799439011",
                name: "Producto sintetico QA",
                description: null,
                price: 1500,
                is_available: true,
                created_at: new Date(),
              },
            ],
          },
        ],
      };
      jest.doMock(RUTA_DB_CONFIG, () => async () => ({
        collection: () => ({
          find: () => ({ toArray: async () => [docMongo] }),
        }),
      }));
      const ProductMongoDAO = require(RUTA_DAO_MONGO);
      const desdeMongo = await new ProductMongoDAO().getAll();

      expect(desdePostgres[0]).toHaveProperty("id");
      expect(desdeMongo[0]).toHaveProperty("id");
      expect(typeof desdePostgres[0].price).toBe(typeof desdeMongo[0].price);
    },
  );
});
