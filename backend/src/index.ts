import "@vibecodeapp/proxy"; // DO NOT REMOVE OTHERWISE VIBECODE PROXY WILL NOT WORK
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { isEmailAllowed } from "./env";
import { auth } from "./auth";
import { sellersRouter } from "./routes/sellers";
import { phonesRouter } from "./routes/phones";
import { dashboardRouter } from "./routes/dashboard";

const app = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

// CORS middleware
const allowed = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/[a-z0-9-]+\.dev\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.com$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.dev$/,
  /^https:\/\/vibecode\.dev$/,
];

app.use(
  "*",
  cors({
    origin: (origin) => (origin && allowed.some((re) => re.test(origin)) ? origin : null),
    credentials: true,
  })
);

app.use("*", logger());

// Auth middleware
app.use("*", async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }
  c.set("user", session.user);
  c.set("session", session.session);
  await next();
});

// Mount auth handler
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// Toutes les autres routes /api/* sont réservées aux utilisateurs connectés et autorisés.
app.use("/api/*", async (c, next) => {
  if (c.req.path.startsWith("/api/auth/")) return next();
  const user = c.get("user");
  if (!user) {
    return c.json({ error: { message: "Connexion requise", code: "UNAUTHORIZED" } }, 401);
  }
  if (!isEmailAllowed(user.email)) {
    return c.json({ error: { message: "Accès refusé", code: "FORBIDDEN" } }, 403);
  }
  await next();
});

// Health check
app.get("/health", (c) => c.json({ status: "ok" }));

// API routes
app.route("/api/sellers", sellersRouter);
app.route("/api/phones", phonesRouter);
app.route("/api/dashboard", dashboardRouter);

const port = Number(process.env.PORT) || 3000;

export default {
  port,
  fetch: app.fetch,
};
