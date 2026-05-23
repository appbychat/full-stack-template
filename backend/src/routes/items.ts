// Example CRUD resource. This is a reference implementation showing the full
// pattern the rest of the app should follow:
//   • validate input with zod (never trust the client),
//   • go through getStore() (driver-agnostic: works on SQLite AND Supabase),
//   • return JSON with correct status codes.
//
// Claude: copy this file as the starting point for new resources. Replace the
// schema + store calls; keep the validation + error handling shape.
import { Router } from "express";
import { z } from "zod";
import { getStore } from "../data/index.js";
import { requireUser } from "../lib/auth.js";

export const itemsRouter = Router();

const newItemSchema = z.object({
  title: z.string().trim().min(1, "title is required").max(500),
  done: z.boolean().optional(),
});

itemsRouter.get("/items", async (_req, res, next) => {
  try {
    res.json(await getStore().listItems());
  } catch (err) {
    next(err);
  }
});

itemsRouter.post("/items", async (req, res, next) => {
  try {
    // When Supabase auth is configured this resolves the signed-in user; when
    // it isn't, it's null and we proceed anonymously (zero-config default).
    // To make this resource private later: if (!user && env.supabaseConfigured)
    //   return res.status(401).json({ message: "unauthorized" });
    await requireUser(req);

    const parsed = newItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message ?? "invalid body" });
    }
    const item = await getStore().createItem(parsed.data);
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

itemsRouter.post("/items/:id/toggle", async (req, res, next) => {
  try {
    const item = await getStore().toggleItem(req.params.id);
    if (!item) return res.status(404).json({ message: "not found" });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

itemsRouter.delete("/items/:id", async (req, res, next) => {
  try {
    const ok = await getStore().deleteItem(req.params.id);
    if (!ok) return res.status(404).json({ message: "not found" });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
