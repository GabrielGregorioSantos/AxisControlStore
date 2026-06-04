import { Router } from "express";
import { supplierController } from "./supplier.controller";

const router = Router();
router.get("/", supplierController.list);
router.get("/:id", supplierController.get);
router.post("/", supplierController.create);
router.put("/:id", supplierController.update);
router.delete("/:id", supplierController.remove);

export { router as supplierRouter };
