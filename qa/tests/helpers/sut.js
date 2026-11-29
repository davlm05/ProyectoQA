/**
 * @fileoverview Helper de las pruebas de auditoria del alcance de David Lopez.
 */

const path = require("path");

const API_SRC = path.resolve(
  __dirname,
  "../../../proyecto/microservices/api/src",
);

const SUT = {
  apiSrc: API_SRC,
  cacheMiddleware: path.join(API_SRC, "middlewares", "cache.js"),
  redisConfig: path.join(API_SRC, "config", "redis.js"),
  errors: path.join(API_SRC, "errors", "index.js"),
  restaurantsRoutes: path.join(API_SRC, "routes", "restaurantsRoutes.js"),
  productsRoutes: path.join(API_SRC, "routes", "productsRoutes.js"),
  menusRoutes: path.join(API_SRC, "routes", "menusRoutes.js"),
};

/**
 * @param {Object} [opts]
 * @param {string|null} [opts.getReturns=null]
 * @param {string[]} [opts.keysReturns=[]]
 */
function createFakeRedis({ getReturns = null, keysReturns = [] } = {}) {
  const calls = { get: [], setEx: [], keys: [], del: [] };

  const client = {
    isOpen: true,
    get: jest.fn(async (key) => {
      calls.get.push(key);
      return getReturns;
    }),
    setEx: jest.fn(async (key, ttl, value) => {
      calls.setEx.push({ key, ttl, value });
      return "OK";
    }),
    keys: jest.fn(async (pattern) => {
      calls.keys.push(pattern);
      return keysReturns;
    }),
    del: jest.fn(async (keys) => {
      calls.del.push(keys);
      return Array.isArray(keys) ? keys.length : 1;
    }),
    on: jest.fn(),
  };

  return { client, calls, connectRedis: jest.fn(async () => {}) };
}

/**
 * @param {Object} [over]
 */
function createMockReq(over = {}) {
  return { method: "GET", originalUrl: "/restaurants", headers: {}, ...over };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    sent: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.sent = body;
      return this;
    },
  };
  res.json = jest.fn(res.json.bind(res));
  return res;
}

module.exports = { SUT, createFakeRedis, createMockReq, createMockRes };
