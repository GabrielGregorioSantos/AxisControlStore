import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useToast } from "@/components/ui/toast";
import { authApi } from "@/features/auth/api";
import { useAuthStore } from "@/store/auth";
import { getApiErrorMessage } from "@/lib/api";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    companyName: "",
    companyEmail: "",
    companyCnpj: "",
    companyPhone: "",
    userName: "",
    userEmail: "",
    userPassword: "",
  });

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.register({
        company: {
          name: form.companyName,
          email: form.companyEmail,
          cnpj: form.companyCnpj || undefined,
          phone: form.companyPhone || undefined,
        },
        user: {
          name: form.userName,
          email: form.userEmail,
          password: form.userPassword,
        },
      });
      setAuth(data);
      toast({
        title: "Empresa cadastrada!",
        description: "Bem-vindo ao AxisControl",
        variant: "success",
      });
      navigate("/");
    } catch (err) {
      toast({
        title: "Erro no cadastro",
        description: getApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 px-4 py-8 relative">
      <div className="absolute inset-0 -z-10 opacity-30">
        <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
      </div>

      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-2xl animate-slide-up">
        <div className="flex justify-center mb-6">
          <Logo size={56} />
        </div>

        <Card className="shadow-xl">
          <CardContent className="p-6 sm:p-8">
            <div className="space-y-1 mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight">Cadastre sua empresa</h1>
              <p className="text-sm text-muted-foreground">
                Comece a usar o AxisControl em segundos
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-sm font-semibold mb-3 text-foreground/80">
                  Dados da empresa
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="companyName">Nome da empresa *</Label>
                    <Input
                      id="companyName"
                      required
                      value={form.companyName}
                      onChange={(e) => set("companyName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyEmail">E-mail comercial *</Label>
                    <Input
                      id="companyEmail"
                      type="email"
                      required
                      value={form.companyEmail}
                      onChange={(e) => set("companyEmail", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyPhone">Telefone</Label>
                    <Input
                      id="companyPhone"
                      value={form.companyPhone}
                      onChange={(e) => set("companyPhone", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="companyCnpj">CNPJ (opcional)</Label>
                    <Input
                      id="companyCnpj"
                      value={form.companyCnpj}
                      onChange={(e) => set("companyCnpj", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-3 text-foreground/80">
                  Dados do administrador
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="userName">Seu nome *</Label>
                    <Input
                      id="userName"
                      required
                      value={form.userName}
                      onChange={(e) => set("userName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="userEmail">Seu e-mail *</Label>
                    <Input
                      id="userEmail"
                      type="email"
                      required
                      value={form.userEmail}
                      onChange={(e) => set("userEmail", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="userPassword">Senha *</Label>
                    <Input
                      id="userPassword"
                      type="password"
                      required
                      minLength={6}
                      value={form.userPassword}
                      onChange={(e) => set("userPassword", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" /> Criar conta
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Faça login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
