import serverless from "serverless-http";
import { app } from "../server/index";

// Export a serverless handler for Vercel (and other serverless hosts)
export const handler = serverless(app as any);

// Vercel expects a default export named "handler" in JS builds
export default handler;
