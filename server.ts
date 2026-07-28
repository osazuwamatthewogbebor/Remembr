import dotenv from "dotenv";
dotenv.config();

const { app, startServer } = await import("./server/index");

await startServer();
