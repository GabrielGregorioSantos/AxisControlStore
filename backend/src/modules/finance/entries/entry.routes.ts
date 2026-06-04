import { Router } from "express";
import { entryController } from "./entry.controller";

const router = Router();
router.get("/", entryController.list);
router.get("/:id", entryController.get);
router.post("/", entryController.create);
router.put("/:id", entryController.update);
router.delete("/:id", entryController.remove);

export { router as entryRouter };
