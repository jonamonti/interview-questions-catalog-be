import { Router } from "express";
import healthController from "./health.controller";
import liveController from "./live.controller";

const healthRoutes = Router();
healthRoutes.get("/", healthController);
// Without the database, for frequent checks (see live.controller.ts)
healthRoutes.get("/live", liveController);

export default healthRoutes;
