import { Router } from "express";
import { auditController } from "./audit.controller";
import { requirePermission } from "../../middlewares/rbac";

const router = Router();

router.get("/", requirePermission("audit:read"), auditController.list);
router.get("/filters", requirePermission("audit:read"), auditController.filters);
router.get("/:id", requirePermission("audit:read"), auditController.detail);

export { router as auditRouter };
