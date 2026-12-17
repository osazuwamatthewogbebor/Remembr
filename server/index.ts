import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { AppState } from "../src/types";

import { handleTTSRoute } from "./tts";
import { getTranslatedState } from "./translation";
import {
  getDefaultState,
  getDefaultOnboardedState,
  loadState,
  saveState,
  getRequestState,
  saveRequestState,
  getPatientNameForUser,
  getDeviceCode,
} from "./state";
import { registerAuthRoutes } from "./routes/auth";
import { registerStateRoutes } from "./routes/state";
import { registerReminderRoutes } from "./routes/reminders";
import { registerContactRoutes } from "./routes/contacts";
import { registerVoiceJournalRoutes } from "./routes/voice-journals";
import { registerNudgeRoutes } from "./routes/nudge";
import { registerDeviceRoutes } from "./routes/device";
import { registerWisdomRoute } from "./routes/wisdom";
import { registerSOSRoutes } from "./routes/sos";


export const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

registerAuthRoutes(app);
registerStateRoutes(app);
registerReminderRoutes(app);
registerContactRoutes(app);
registerVoiceJournalRoutes(app);
registerNudgeRoutes(app);
registerDeviceRoutes(app);
registerWisdomRoute(app);
registerSOSRoutes(app);
app.post("/api/tts", handleTTSRoute);

export async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}
