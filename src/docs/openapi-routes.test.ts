import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";

// The shape of the layers in Express 5 (package "router" 2.x). It is not a
// public API, so the guard test below fails if it changes.
interface Layer {
  rawPath?: unknown;
  route?: { path: string; methods: Record<string, boolean> };
  handle: { stack?: Layer[] };
}

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"];

// Swagger UI files, not part of the API.
const SKIPPED_MOUNTS = ["/docs"];

function collectRoutes(stack: Layer[], prefix: string): string[] {
  return stack.flatMap((layer) => {
    if (layer.route !== undefined) {
      const path = (prefix + layer.route.path)
        .replace(/\/$/, "")
        .replace(/:(\w+)/g, "{$1}");
      return Object.keys(layer.route.methods)
        .filter((method) => HTTP_METHODS.includes(method))
        .map((method) => `${method.toUpperCase()} ${path}`);
    }
    const mount = typeof layer.rawPath === "string" ? layer.rawPath : "/";
    if (layer.handle.stack === undefined || SKIPPED_MOUNTS.includes(mount)) {
      return [];
    }
    return collectRoutes(
      layer.handle.stack,
      mount === "/" ? prefix : prefix + mount,
    );
  });
}

function appRoutes(): string[] {
  const router = (app as unknown as { router: { stack: Layer[] } }).router;
  return collectRoutes(router.stack, "").sort();
}

function documentedRoutes(): string[] {
  const description = parse(
    readFileSync(new URL("../../docs/openapi.yaml", import.meta.url), "utf8"),
  ) as { paths: Record<string, Record<string, unknown>> };
  return Object.entries(description.paths)
    .flatMap(([path, item]) =>
      Object.keys(item)
        .filter((key) => HTTP_METHODS.includes(key))
        .map((method) => `${method.toUpperCase()} ${path}`),
    )
    .sort();
}

describe("docs/openapi.yaml", () => {
  it("finds the routes of the app", () => {
    expect(appRoutes()).toContain("GET /media");
    expect(appRoutes()).toContain("POST /auth/login");
  });

  it("describes every route of the app and no other routes", () => {
    expect(documentedRoutes()).toEqual(appRoutes());
  });
});
