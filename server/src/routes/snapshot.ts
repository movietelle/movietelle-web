import { Router } from "express";
import { buildAppSnapshot } from "../snapshot/build-app-snapshot.js";

export const snapshotRouter = Router();

snapshotRouter.get("/snapshot", async (_req, res) => {
  try {
    const data = await buildAppSnapshot();
    return res.json(data);
  } catch (error) {
    console.error("snapshot failed", error);
    return res.status(500).json({
      error: "Unable to load application snapshot.",
    });
  }
});