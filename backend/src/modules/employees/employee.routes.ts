import { Router } from "express";
import { employeeController } from "./employee.controller";
import { requirePermission } from "../../middlewares/rbac";

const router = Router();
router.get("/", requirePermission("employees:read"), employeeController.list);
router.get("/:id", requirePermission("employees:read"), employeeController.get);
router.post("/", requirePermission("employees:manage"), employeeController.create);
router.put("/:id", requirePermission("employees:manage"), employeeController.update);
router.delete("/:id", requirePermission("employees:manage"), employeeController.remove);

export { router as employeeRouter };
