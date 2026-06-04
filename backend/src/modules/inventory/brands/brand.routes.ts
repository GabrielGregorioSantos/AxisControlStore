import { Router } from "express";
import { brandController } from "./brand.controller";

const router = Router();
router.get("/", brandController.list);
router.get("/:id", brandController.get);
router.post("/", brandController.create);
router.put("/:id", brandController.update);
router.delete("/:id", brandController.remove);

export { router as brandRouter };
