import { Router } from "express";
import { payableController } from "./payable.controller";

const router = Router();
router.get("/", payableController.list);
router.post("/", payableController.create);
router.put("/:id", payableController.update);
router.delete("/:id", payableController.remove);
router.post("/:id/pay", payableController.pay);

export { router as payableRouter };
