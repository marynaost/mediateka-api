import { readFileSync } from "node:fs";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import type { JsonObject } from "swagger-ui-express";
import { parse } from "yaml";

const description = parse(
  readFileSync(new URL("../../docs/openapi.yaml", import.meta.url), "utf8"),
) as JsonObject;

export const docsRouter = Router();

// The Swagger UI package has its own index.html, which shows a sample API.
docsRouter.get("/index.html", (_req, res) => {
  res.redirect("./");
});
docsRouter.use(swaggerUi.serve);
docsRouter.get(
  "/",
  swaggerUi.setup(description, {
    customSiteTitle: "Mediateka API",
    // Open every form ready to send, without the "Try it out" click.
    swaggerOptions: { tryItOutEnabled: true },
  }),
);
