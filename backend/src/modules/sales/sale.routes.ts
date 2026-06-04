import { Router } from "express";
import { saleController } from "./sale.controller";

const router = Router();

router.get("/summary", saleController.summary);
router.get("/", saleController.list);
router.get("/:id", saleController.get);
router.post("/", saleController.create);
router.post("/:id/cancel", saleController.cancel);

export { router as saleRouter };
