import { Router } from "express";
import { reportController } from "./report.controller";

const router = Router();
router.get("/summary", reportController.summary);
router.get("/cashflow", reportController.cashflow);
router.get("/by-category", reportController.byCategory);
router.get("/monthly", reportController.monthly);

export { router as financeReportsRouter };
