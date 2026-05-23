// Liveness + config introspection. Safe to expose; returns no secrets.
// The frontend landing page calls this to show that the API is reachable and
// which data driver is active.
import { Router } from "express";
import { env } from "../env.js";
import { getStore } from "../data/index.js";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({
    ok: true,
    driver: getStore().driver,
    supabaseConfigured: env.supabaseConfigured,
    time: new Date().toISOString(),
  });
});
