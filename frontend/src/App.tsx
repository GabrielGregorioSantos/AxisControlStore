import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "@/routes/AppRoutes";
import { ToastProvider } from "@/components/ui/toast";
import { useAuthStore } from "@/store/auth";
import { usePermissionsStore } from "@/store/permissions";

function PermissionsLoader() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const fetch = usePermissionsStore((s) => s.fetch);
  const reset = usePermissionsStore((s) => s.reset);

  useEffect(() => {
    if (isAuthenticated) {
      fetch();
    } else {
      reset();
    }
  }, [isAuthenticated, fetch, reset]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <PermissionsLoader />
        <AppRoutes />
      </ToastProvider>
    </BrowserRouter>
  );
}
