import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { categoryRouter } from "../modules/inventory/categories/category.routes";
import { brandRouter } from "../modules/inventory/brands/brand.routes";
import { productRouter } from "../modules/inventory/products/product.routes";
import { movementRouter } from "../modules/inventory/movements/movement.routes";
import { supplierRouter } from "../modules/suppliers/supplier.routes";
import { customerRouter } from "../modules/customers/customer.routes";
import { saleRouter } from "../modules/sales/sale.routes";
import { expenseCategoryRouter } from "../modules/finance/categories/expenseCategory.routes";
import { entryRouter } from "../modules/finance/entries/entry.routes";
import { payableRouter } from "../modules/finance/payables/payable.routes";
import { receivableRouter } from "../modules/finance/receivables/receivable.routes";
import { financeReportsRouter } from "../modules/finance/reports/report.routes";
import { employeeRouter } from "../modules/employees/employee.routes";
import { userRouter } from "../modules/users/user.routes";
import { commissionRouter } from "../modules/commissions/commission.routes";
import { reportsRouter } from "../modules/reports/report.routes";
import { auditRouter } from "../modules/audit/audit.routes";

const router = Router();

router.use("/auth", authRouter);

// ===== Estoque =====
router.use(
  "/categories",
  requireAuth,
  requirePermission("products:read", "categories:manage"),
  categoryRouter
);
router.use(
  "/brands",
  requireAuth,
  requirePermission("products:read", "brands:manage"),
  brandRouter
);
router.use(
  "/products",
  requireAuth,
  requirePermission("products:read"),
  productRouter
);
router.use(
  "/stock-movements",
  requireAuth,
  requirePermission("stock:read", "stock:movement"),
  movementRouter
);

// ===== Comercial =====
router.use(
  "/suppliers",
  requireAuth,
  requirePermission("suppliers:read", "suppliers:manage"),
  supplierRouter
);
router.use(
  "/customers",
  requireAuth,
  requirePermission("customers:read", "customers:manage"),
  customerRouter
);
router.use(
  "/sales",
  requireAuth,
  requirePermission("sales:read", "sales:create"),
  saleRouter
);

// ===== Financeiro =====
router.use(
  "/finance/categories",
  requireAuth,
  requirePermission("finance:read", "finance:manage"),
  expenseCategoryRouter
);
router.use(
  "/finance/entries",
  requireAuth,
  requirePermission("finance:read", "finance:manage"),
  entryRouter
);
router.use(
  "/finance/payables",
  requireAuth,
  requirePermission("finance:read", "finance:manage", "finance:pay"),
  payableRouter
);
router.use(
  "/finance/receivables",
  requireAuth,
  requirePermission("finance:read", "finance:manage", "finance:receive"),
  receivableRouter
);
router.use(
  "/finance/reports",
  requireAuth,
  requirePermission("finance:read", "reports:read"),
  financeReportsRouter
);

// ===== Pessoas e Acesso =====
// (cada router já aplica suas próprias permissões granulares)
router.use("/employees", requireAuth, employeeRouter);
router.use("/users", requireAuth, userRouter);
router.use("/commissions", requireAuth, commissionRouter);

// ===== Relatórios =====
router.use("/reports", requireAuth, reportsRouter);

// ===== Auditoria =====
router.use("/audit", requireAuth, auditRouter);

router.get("/health", (_req, res) =>
  res.json({ ok: true, service: "axiscontrol-api", time: new Date().toISOString() })
);

export { router as apiRouter };
