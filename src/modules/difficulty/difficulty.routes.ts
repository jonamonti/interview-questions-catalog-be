import { Router } from "express";
import listDifficultiesController from "./controllers/list-difficulties.controller";

const difficultyRoutes = Router();
difficultyRoutes.get("/", listDifficultiesController);
export default difficultyRoutes;
