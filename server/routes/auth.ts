import express from "express";
import { createProfile, verifyProfile } from "../db";
import { getDeviceCode } from "../state";

export function registerAuthRoutes(app: express.Application): void {
  app.post("/api/auth/signup", async (req, res) => {
    const { email, password, caregiverName, patientName, homeAddress, passcode } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    try {
      const session = await createProfile(email, password, {
        caregiverName,
        patientName,
        homeAddress,
        passcode,
      });

      res.json({
        success: true,
        user: { id: session.id, email },
        token: session.token,
        pairingCode: getDeviceCode(session.id),
      });
    } catch (err: any) {
      console.error("Signup failed:", err);
      res.status(400).json({ error: err.message || "Signup failed." });
    }
  });

  app.post("/api/auth/signin", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    try {
      const session = await verifyProfile(email, password);
      if (!session) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      res.json({
        success: true,
        user: { id: session.id, email },
        token: session.token,
        pairingCode: getDeviceCode(session.id),
      });
    } catch (err: any) {
      console.error("Signin failed:", err);
      res.status(401).json({ error: err.message || "Signin failed." });
    }
  });
}
