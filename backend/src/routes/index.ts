import { Router } from "express";
import { adminRouter } from "./admin.routes";
import { configRouter } from "./config.routes";
import { filesRouter } from "./files.routes";
import { healthRouter } from "./health.routes";
import { imageRouter } from "./image.routes";
import { settingsRouter } from "./settings.routes";
import { storageRouter } from "./storage.routes";
import { usersRouter } from "./users.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/files", filesRouter);
apiRouter.use("/image", imageRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/storage", storageRouter);
apiRouter.use("/", configRouter);
