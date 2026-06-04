import { Router } from "express";
import { receivableController } from "./receivable.controller";

const router = Router();
router.get("/", receivableController.list);
router.post("/", receivableController.create);
router.put("/:id", receivableController.update);
router.delete("/:id", receivableController.remove);
router.post("/:id/receive", receivableController.receive);

export { router as receivableRouter };
