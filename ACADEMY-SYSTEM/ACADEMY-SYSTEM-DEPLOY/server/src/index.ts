import "dotenv/config";
import express from "express";
import session from "express-session";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { authRouter } from "./auth";
import { api } from "./routes";

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(session({
  name: "academy.sid",
  secret: process.env.SESSION_SECRET || "development-only-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 8 }
}));
app.get("/health", (_req, res) => res.json({ ok: true, service: "ACADEMY SYSTEM API" }));
app.use("/auth", authRouter);
app.use("/api", api);

// Serve the built React app from the same origin as the API.
const clientDist = path.resolve(__dirname, "../../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/auth/")) return next();
  res.sendFile(path.join(clientDist, "index.html"));
});
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.name === "ZodError") return res.status(400).json({ error: "VALIDATION_ERROR", details: err.issues });
  console.error(err);
  res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
});
app.set("trust proxy", 1);
app.listen(Number(process.env.PORT || 4000), () => console.log("ACADEMY API running"));
