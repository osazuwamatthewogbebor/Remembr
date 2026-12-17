import express from "express";
import { getRequestState, getDeviceCode } from "../state";
import { getSupabase } from "../db";
import { getTranslatedState } from "../translation";

export function registerDeviceRoutes(app: express.Application): void {
  app.get("/api/device/code", async (req, res) => {
    const { userId } = await getRequestState(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    res.json({ code: getDeviceCode(userId) });
  });

  app.post("/api/device/setup", async (req, res) => {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: "Code is required" });
    }

    const normalizedCode = code.toUpperCase().trim();

    const supabase = getSupabase();
    try {
      const { data, error } = await supabase.from("states").select("user_id, state");
      if (!error && data) {
        for (const row of data) {
          if (row.user_id && getDeviceCode(row.user_id) === normalizedCode) {
            return res.json({
              success: true,
              userId: row.user_id,
              token: `device-token-${row.user_id}`,
              state: await getTranslatedState(row.state as any)
            });
          }
        }
      }
    } catch (err) {
      console.error("Error during device code lookup with Supabase:", err);
    }

    res.status(404).json({ error: "Invalid device connection code. Please check and try again." });
  });
}