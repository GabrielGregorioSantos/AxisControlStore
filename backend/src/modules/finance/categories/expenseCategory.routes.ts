import { Router } from "express";
import { expenseCategoryController } from "./expenseCategory.controller";

const router = Router();
router.get("/", expenseCategoryController.list);
router.get("/:id", expenseCategoryController.get);
router.post("/", expenseCategoryController.create);
router.put("/:id", expenseCategoryController.update);
router.delete("/:id", expenseCategoryController.remove);

export { router as expenseCategoryRouter };
