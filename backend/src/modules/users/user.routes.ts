import { Router } from "express";
import { userController } from "./user.controller";
import { requirePermission } from "../../middlewares/rbac";

const router = Router();

router.get("/me/permissions", userController.myPermissions);

router.get("/", requirePermission("users:read", "users:manage"), userController.list);
router.get("/:id", requirePermission("users:read", "users:manage"), userController.get);
router.post("/", requirePermission("users:manage"), userController.create);
router.put("/:id", requirePermission("users:manage"), userController.update);
router.post(
  "/:id/change-password",
  requirePermission("users:manage"),
  userController.changePassword
);
router.delete("/:id", requirePermission("users:manage"), userController.remove);

export { router as userRouter };
