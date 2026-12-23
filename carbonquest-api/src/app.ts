import cors from "cors";
import express, { Application, NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { apiReference } from "@scalar/express-api-reference";
import client from "prom-client";
import { swaggerSpec } from "./config/swagger.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { authLimiter, limiter } from "./middleware/rate-limit.middleware.js";

import articleRoutes from "./routes/article.routes.js";
import auditRoutes from "./routes/audit.routes.js";
import authRoutes from "./routes/auth.routes.js";
import { badgeRoutes, userBadgeRoutes } from "./routes/badge.routes.js";
import fileRoutes from "./routes/file.routes.js";
import missionRoutes from "./routes/mission.routes.js";
import organizationRoutes from "./routes/organization.routes.js";
import quizRoutes from "./routes/quiz.routes.js";
import sessionRoutes from "./routes/session.routes.js";
import userMissionRoutes from "./routes/user-mission.routes.js";
import userRoutes from "./routes/user.routes.js";

const metricsRegister = new client.Registry();
if (process.env.NODE_ENV !== "test") {
  client.collectDefaultMetrics({ register: metricsRegister });
}

const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [metricsRegister],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegister],
});

export const createApp = (): Application => {
  const app = express();

  app.set("trust proxy", 1);
  app.use(cors());

  // Expose health and Prometheus metrics before rate limiting so probes and scrapes never hit 429.
  app.get("/metrics", async (_req: Request, res: Response) => {
    res.set("Content-Type", metricsRegister.contentType);
    res.end(await metricsRegister.metrics());
  });

  app.get(["/", "/api/health"], (_req: Request, res: Response) => {
    res.json({
      success: true,
      message: "Gamification API OK",
    });
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    const end = httpRequestDurationSeconds.startTimer();
    res.on("finish", () => {
      const route = req.route?.path
        ? `${req.baseUrl}${req.route.path}`
        : req.path;
      const labels = {
        method: req.method,
        route,
        status_code: String(res.statusCode),
      };
      httpRequestsTotal.inc(labels);
      end(labels);
    });
    next();
  });

  // CSP and COEP are disabled so the Scalar API docs page keeps working.
  app.use(
    helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false })
  );
  app.use(limiter);
  app.use(express.json({ limit: "1mb" }));

  app.get("/openapi.json", (_req: Request, res: Response) => {
    res.json(swaggerSpec);
  });

  app.use(
    "/docs",
    apiReference({
      pageTitle: "CarbonQuest API Documentation",
      spec: {
        content: swaggerSpec,
      },
    })
  );

  app.use("/auth", authLimiter, authRoutes);
  app.use("/files", fileRoutes);
  app.use("/users", userRoutes);
  app.use("/organizations", organizationRoutes);
  app.use("/missions", missionRoutes);
  app.use("/user-missions", userMissionRoutes);
  app.use("/quizzes", quizRoutes);
  app.use("/badges", badgeRoutes);
  app.use("/audit-logs", auditRoutes);
  app.use("/me", sessionRoutes);
  app.use("/me", userMissionRoutes);
  app.use("/me", userBadgeRoutes);
  app.use("/articles", articleRoutes);

  app.use(errorHandler);

  return app;
};
