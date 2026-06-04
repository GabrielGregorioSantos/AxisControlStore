import { Menu, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useAuthStore } from "@/store/auth";
import { useNavigate } from "react-router-dom";
import { ROLE_LABEL, Role } from "@/lib/permissions";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, tenant, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/80 backdrop-blur px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        className="lg:hidden rounded-md p-2 hover:bg-accent"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1">
        <h1 className="hidden md:block text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{tenant?.name}</span>
          {" · GregEstoque"}
        </h1>
      </div>

      <ThemeToggle />

      <div className="hidden sm:flex items-center gap-2 pl-3 border-l">
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-semibold text-sm">
          {user?.name?.[0]?.toUpperCase() ?? "U"}
        </div>
        <div className="text-sm leading-tight">
          <p className="font-medium">{user?.name}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            {user?.role ? ROLE_LABEL[user.role as Role] ?? user.role : ""}
          </p>
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={handleLogout}
        aria-label="Sair"
        title="Sair"
      >
        <LogOut className="h-5 w-5" />
      </Button>
    </header>
  );
}
