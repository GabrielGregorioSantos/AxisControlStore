import { Router } from "express";
import { movementController } from "./movement.controller";

const router = Router();
router.get("/", movementController.list);
router.post("/", movementController.create);

export { router as movementRouter };
