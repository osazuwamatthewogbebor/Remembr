import express from "express";
import { getRequestState, getDefaultState, getDeviceCode, loadState } from "../state";
import { getSupabase } from "../db";
import { getTranslatedState } from "../translation";

export function registerDeviceRoutes(app: express.Application): void {
  app.get("/api/device/code", async (req, res) => {
    const { userId } = await getRequestState(req);
    if (!userId) {
      return res.json({ code: "123456" });
    }
    res.json({ code: getDeviceCode(userId) });
  });

  app.post("/api/device/setup", async (req, res) => {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: "Code is required" });
    }

    if (code === "123456" || code === "482910") {
      const state = loadState();
      return res.json({
        success: true,
        userId: "demo-usr-default",
        token: "demo-token-default",
        state: await getTranslatedState(state)
      });
    }

    const supabase = getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("states").select("user_id, state");
        if (!error && data) {
          for (const row of data) {
            if (row.user_id && getDeviceCode(row.user_id) === code) {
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
    }

    const fallbackCode = getDeviceCode("demo-usr-default");
    if (code === fallbackCode) {
      const state = loadState();
      return res.json({
        success: true,
        userId: "demo-usr-default",
        token: "demo-token-default",
        state: await getTranslatedState(state)
      });
    }

    res.status(404).json({ error: "Invalid device connection code. Please check and try again." });
  });
}
