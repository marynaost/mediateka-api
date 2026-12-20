import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it("opens the page without a session", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("swagger-ui");
  });

  it("gives the page the API description", async () => {
    const res = await request(app).get("/docs/swagger-ui-init.js");

    expect(res.status).toBe(200);
    expect(res.text).toContain('"/media/{id}"');
  });

  it("redirects /docs/index.html to the page of this API", async () => {
    const res = await request(app).get("/docs/index.html").redirects(1);

    expect(res.status).toBe(200);
    expect(res.text).toContain("<title>Mediateka API</title>");
  });

  it("returns 404 for an unknown path under /docs", async () => {
    const getRes = await request(app).get("/docs/nope");
    const deleteRes = await request(app).delete("/docs/nope");

    expect(getRes.status).toBe(404);
    expect(getRes.body).toEqual({ message: "Route not found" });
    expect(deleteRes.status).toBe(404);
  });
});
