import express from "express";
import { createProfile, verifyProfile, sendPasswordResetEmail, updatePassword, getProfile } from "../db";
import { getDeviceCode, getPasscodeForUser } from "../state";

export function registerAuthRoutes(app: express.Application): void {
  app.post("/api/auth/signup", async (req, res) => {
    const { email, password, caregiverName, patientName, homeAddress, passcode } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    if (!caregiverName || !patientName) {
      return res.status(400).json({ error: "Caregiver name and loved one's name are required for signup." });
    }

    if (!passcode || passcode.length < 4) {
      return res.status(400).json({ error: "Passcode must be at least 4 digits." });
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

      const passcode = await getPasscodeForUser(session.id);
      const profile = await getProfile(session.id);
      const fallbackPasscode = profile?.passcode || null;

      res.json({
        success: true,
        user: { id: session.id, email },
        token: session.token,
        pairingCode: getDeviceCode(session.id),
        passcode: passcode || fallbackPasscode,
      });
    } catch (err: any) {
      console.error("Signin failed:", err);
      res.status(401).json({ error: err.message || "Signin failed." });
    }
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required." });
    }

    try {
      await sendPasswordResetEmail(email);
      res.json({ success: true, message: "Password reset email sent. Check your inbox." });
    } catch (err: any) {
      console.error("Forgot password failed:", err);
      res.status(400).json({ error: err.message || "Failed to send reset email." });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    const { password, token } = req.body;

    if (!password || !token) {
      return res.status(400).json({ error: "Password and reset token are required." });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    try {
      await updatePassword(password);
      res.json({ success: true, message: "Password updated successfully." });
    } catch (err: any) {
      console.error("Reset password failed:", err);
      res.status(400).json({ error: err.message || "Failed to update password." });
    }
  });
}