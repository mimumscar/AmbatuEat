const { getDefaultConfig } = require("expo/metro-config");
const http = require("node:http");
const https = require("node:https");
const config = getDefaultConfig(__dirname);
const previous = config.server.enhanceMiddleware;
const routes = [
  [
    "/atlas/catalog",
    process.env.AMBATUEAT_CATALOG_PORT || process.env.AMBATUEAT_CORE_PORT,
    /^\/api\/restaurants(?:\/\d+(?:\/menus(?:\/\d+\/nutrition-match)?)?)?$/,
  ],
  [
    "/atlas/core",
    process.env.AMBATUEAT_CORE_PORT,
    /^\/api\/(?:health|v1\/(?:auth\/(?:login|logout|register)|integrations\/(?:move\/walking-calories|nourish\/(?:products\/\d{4,24}|menu-estimate))|catalog\/(?:dishes|photos\/[a-f0-9]{32})|admin\/(?:restaurants|regional-foods(?:\/[\w-]+)?|trails)|routes\/walking|walking-trails|regional-foods|journeys(?:\/[\w-]+(?:\/visits\/[\w-]+)?)?))$/,
  ],
];
config.server.enhanceMiddleware = (middleware, server) => {
  const next = previous ? previous(middleware, server) : middleware;
  return (req, res, done) => {
    const url = new URL(req.url, "http://localhost");
    const route = routes.find(([prefix]) =>
      url.pathname.startsWith(prefix + "/"),
    );
    if (!route) return next(req, res, done);
    const pathname = url.pathname.slice(route[0].length);
    if (!route[2].test(pathname)) {
      res.writeHead(404);
      return res.end();
    }
    const headers = { "content-type": "application/json" };
    if (req.headers.authorization)
      headers.authorization = req.headers.authorization;
    const transport = route[1] ? http : https;
    const upstream = transport.request(
      {
        hostname: route[1] ? "127.0.0.1" : "pawpaw.stei.fun",
        port: route[1] || 443,
        path: pathname + url.search,
        method: req.method,
        headers,
        timeout: 12000,
      },
      (response) => {
        res.writeHead(response.statusCode, {
          "Content-Type": response.headers["content-type"] || "application/json",
          "Cache-Control": "no-store",
        });
        response.pipe(res);
      },
    );
    upstream.on("timeout", () => upstream.destroy());
    upstream.on("error", () => {
      if (!res.headersSent)
        res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "API lokal belum tersambung." }));
    });
    req.pipe(upstream);
  };
};
module.exports = config;
