import { Router } from "express";
import { reportController } from "./report.controller";
import { requirePermission } from "../../middlewares/rbac";

const router = Router();

// Todas as rotas exigem reports:read
router.use(requirePermission("reports:read"));

router.get("/sales", reportController.salesByPeriod);
router.get("/sales/export", reportController.salesByPeriodExport);

router.get("/products/abc", reportController.productAbc);
router.get("/products/abc/export", reportController.productAbcExport);

router.get("/dre", reportController.dre);
router.get("/dre/export", reportController.dreExport);

router.get("/profitability", reportController.profitabilityByCategory);
router.get("/profitability/export", reportController.profitabilityExport);

router.get("/stock", reportController.stockAnalysis);
router.get("/stock/export", reportController.stockAnalysisExport);

export { router as reportsRouter };
