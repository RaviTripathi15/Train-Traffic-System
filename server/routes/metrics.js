import express from "express";
import { getHistory } from "../db.js";

const router = express.Router();

router.get("/history", (req, res) => {
  try {
    res.json(getHistory(req.query.limit));
  } catch (error) {
    res.status(500).json({ error: "Unable to load metrics history" });
  }
});

export default router;
