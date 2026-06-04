import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute, PublicOnlyRoute } from "@/routes/ProtectedRoute";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import DashboardPage from "@/pages/DashboardPage";
import ProductsPage from "@/pages/ProductsPage";
import CategoriesPage from "@/pages/CategoriesPage";
import BrandsPage from "@/pages/BrandsPage";
import MovementsPage from "@/pages/MovementsPage";
import LowStockPage from "@/pages/LowStockPage";
import SuppliersPage from "@/pages/SuppliersPage";
import CustomersPage from "@/pages/CustomersPage";
import SalesPage from "@/pages/SalesPage";
import SalesNewPage from "@/pages/SalesNewPage";
import SaleDetailPage from "@/pages/SaleDetailPage";
import FinanceDashboardPage from "@/pages/FinanceDashboardPage";
import CashflowPage from "@/pages/CashflowPage";
import PayablesPage from "@/pages/PayablesPage";
import ReceivablesPage from "@/pages/ReceivablesPage";
import ExpenseCategoriesPage from "@/pages/ExpenseCategoriesPage";
import EmployeesPage from "@/pages/EmployeesPage";
import UsersPage from "@/pages/UsersPage";
import CommissionsPage from "@/pages/CommissionsPage";
import ReportsHubPage from "@/pages/ReportsHubPage";
import ReportSalesPage from "@/pages/ReportSalesPage";
import ReportAbcPage from "@/pages/ReportAbcPage";
import ReportDrePage from "@/pages/ReportDrePage";
import ReportProfitabilityPage from "@/pages/ReportProfitabilityPage";
import ReportStockPage from "@/pages/ReportStockPage";
import AuditPage from "@/pages/AuditPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />

          {/* Estoque */}
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/movements" element={<MovementsPage />} />
          <Route path="/low-stock" element={<LowStockPage />} />

          {/* Comercial */}
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/sales/new" element={<SalesNewPage />} />
          <Route path="/sales/:id" element={<SaleDetailPage />} />

          {/* Financeiro */}
          <Route path="/finance" element={<FinanceDashboardPage />} />
          <Route path="/finance/cashflow" element={<CashflowPage />} />
          <Route path="/finance/payables" element={<PayablesPage />} />
          <Route path="/finance/receivables" element={<ReceivablesPage />} />
          <Route path="/finance/categories" element={<ExpenseCategoriesPage />} />

          {/* Pessoas e acesso */}
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/commissions" element={<CommissionsPage />} />

          {/* Relatórios */}
          <Route path="/reports" element={<ReportsHubPage />} />
          <Route path="/reports/sales" element={<ReportSalesPage />} />
          <Route path="/reports/abc" element={<ReportAbcPage />} />
          <Route path="/reports/dre" element={<ReportDrePage />} />
          <Route path="/reports/profitability" element={<ReportProfitabilityPage />} />
          <Route path="/reports/stock" element={<ReportStockPage />} />

          {/* Auditoria */}
          <Route path="/audit" element={<AuditPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
