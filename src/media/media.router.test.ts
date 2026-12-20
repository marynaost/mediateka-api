import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  describe("sort by rating", () => {
    // Created oldest to newest.
    const items = [
      { title: "A", type: "book", status: "completed", rating: 3 },
      { title: "B", type: "book", status: "completed", rating: 5 },
      { title: "C", type: "book", status: "planned" },
      { title: "D", type: "book", status: "completed", rating: 3 },
      { title: "E", type: "book", status: "completed", rating: 1 },
      { title: "F", type: "book", status: "in_progress" },
    ];

    beforeEach(async () => {
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    function titles(res: request.Response): string[] {
      return (res.body as { items: { title: string }[] }).items.map(
        (item) => item.title,
      );
    }

    it("lists the highest rating first when no order is given", async () => {
      const res = await agent.get("/media?sort=rating");

      expect(res.status).toBe(200);
      expect(titles(res)).toEqual(["B", "D", "A", "E", "F", "C"]);
    });

    it("lists the highest rating first with order=desc", async () => {
      const res = await agent.get("/media?sort=rating&order=desc");

      expect(titles(res)).toEqual(["B", "D", "A", "E", "F", "C"]);
    });

    it("lists the lowest rating first with order=asc, unrated items last", async () => {
      const res = await agent.get("/media?sort=rating&order=asc");

      expect(titles(res)).toEqual(["E", "D", "A", "B", "F", "C"]);
    });

    it("keeps the newest first order without sort", async () => {
      const res = await agent.get("/media");

      expect(titles(res)).toEqual(["F", "E", "D", "C", "B", "A"]);
    });

    it("works with the status filter", async () => {
      const completed = await agent.get("/media?sort=rating&status=completed");
      const planned = await agent.get("/media?sort=rating&status=planned");

      expect(titles(completed)).toEqual(["B", "D", "A", "E"]);
      expect(completed.body).toMatchObject({ totalItems: 4 });
      expect(titles(planned)).toEqual(["C"]);
    });

    it("puts each item on exactly one page with the same totals", async () => {
      const first = await agent.get("/media?sort=rating&perPage=4&page=1");
      const second = await agent.get("/media?sort=rating&perPage=4&page=2");
      const unsorted = await agent.get("/media?perPage=4");

      expect([...titles(first), ...titles(second)]).toEqual([
        "B",
        "D",
        "A",
        "E",
        "F",
        "C",
      ]);
      const totals = { totalItems: 6, totalPages: 2 };
      expect(unsorted.body).toMatchObject(totals);
      expect(first.body).toMatchObject(totals);
      expect(second.body).toMatchObject(totals);
    });

    it.each([
      ["an unknown sort", "sort=title", "sort"],
      ["an empty sort", "sort=", "sort"],
      ["a repeated sort", "sort=rating&sort=rating", "sort"],
      ["an unknown order", "sort=rating&order=up", "order"],
      ["an empty order", "sort=rating&order=", "order"],
      ["a repeated order", "sort=rating&order=asc&order=asc", "order"],
      ["an order without sort", "order=asc", "order"],
    ])("rejects %s", async (_name, query, field) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("message");
      expect(res.body).toHaveProperty(`errors.${field}`);
    });
  });

  describe("filter by type", () => {
    // Created oldest to newest.
    const items = [
      { title: "A", type: "book", status: "completed", rating: 3 },
      { title: "B", type: "game", status: "completed", rating: 5 },
      { title: "C", type: "book", status: "planned" },
      { title: "D", type: "book", status: "completed", rating: 5 },
      { title: "E", type: "movie", status: "planned" },
    ];

    beforeEach(async () => {
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    function titles(res: request.Response): string[] {
      return (res.body as { items: { title: string }[] }).items.map(
        (item) => item.title,
      );
    }

    it("lists and counts only the items of the type", async () => {
      const res = await agent.get("/media?type=book&perPage=2");

      expect(res.status).toBe(200);
      expect(titles(res)).toEqual(["D", "C"]);
      expect(res.body).toMatchObject({ totalItems: 3, totalPages: 2 });
    });

    it("lists the items of all types without the filter", async () => {
      const res = await agent.get("/media");

      expect(titles(res)).toEqual(["E", "D", "C", "B", "A"]);
      expect(res.body).toMatchObject({ totalItems: 5 });
    });

    it("works with the status filter", async () => {
      const res = await agent.get("/media?type=book&status=completed");

      expect(titles(res)).toEqual(["D", "A"]);
      expect(res.body).toMatchObject({ totalItems: 2 });
    });

    it("works with the sort by rating", async () => {
      const res = await agent.get("/media?type=book&sort=rating&order=asc");

      expect(titles(res)).toEqual(["A", "D", "C"]);
    });

    it("puts each filtered item on exactly one page with the same totals", async () => {
      const first = await agent.get("/media?type=book&perPage=2&page=1");
      const second = await agent.get("/media?type=book&perPage=2&page=2");

      expect([...titles(first), ...titles(second)]).toEqual(["D", "C", "A"]);
      const totals = { totalItems: 3, totalPages: 2 };
      expect(first.body).toMatchObject(totals);
      expect(second.body).toMatchObject(totals);
    });

    it("returns an empty list when there are no items of the type", async () => {
      const res = await agent.get("/media?type=series");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [],
        totalItems: 0,
        totalPages: 0,
      });
    });

    it("lists an item under its new type after the type changes", async () => {
      const movie = await prisma.mediaItem.findFirstOrThrow({
        where: { title: "E" },
      });
      await agent.patch(`/media/${movie.id}`).send({ type: "book" });

      const books = await agent.get("/media?type=book");
      const movies = await agent.get("/media?type=movie");

      expect(titles(books)).toEqual(["E", "D", "C", "A"]);
      expect(movies.body).toMatchObject({ items: [], totalItems: 0 });
    });

    it.each([
      ["an unknown type", "type=podcast"],
      ["an empty type", "type="],
      ["a repeated type", "type=book&type=movie"],
      ["a capitalized type", "type=Book"],
      ["an upper case type", "type=BOOK"],
    ])("rejects %s", async (_name, query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("message");
      expect(res.body).toHaveProperty("errors.type");
    });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists and counts only the user's own items when sorted by rating", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?sort=rating");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists and counts only the user's own items when filtered by type", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
