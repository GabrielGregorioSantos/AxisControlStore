import { Router } from "express";
import { commissionController } from "./commission.controller";
import { requirePermission } from "../../middlewares/rbac";

const router = Router();
router.get("/ranking", requirePermission("commissions:read"), commissionController.ranking);
router.get("/sellers/:sellerId", requirePermission("commissions:read"), commissionController.sellerDetail);

export { router as commissionRouter };
