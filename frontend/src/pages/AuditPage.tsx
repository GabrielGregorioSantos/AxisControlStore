import { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Filter,
  Eye,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import {
  auditApi,
  AuditAction,
  AuditLog,
  AuditFilters,
  ACTION_LABEL,
  ACTION_COLOR,
} from "@/features/audit/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

function thirtyDaysAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function AuditPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [totalPages, setTotalPages] = useState(1);
  const [filtersMeta, setFiltersMeta] = useState<AuditFilters | null>(null);

  // filtros
  const [from, setFrom] = useState(thirtyDaysAgo());
  const [to, setTo] = useState(today());
  const [action, setAction] = useState<string>("");
  const [entityType, setEntityType] = useState<string>("");
  const [userId, setUserId] = useState<string>("");
  const [q, setQ] = useState("");

  const [detail, setDetail] = useState<AuditLog | null>(null);

  async function loadFilters() {
    try {
      const f = await auditApi.filters();
      setFiltersMeta(f);
    } catch {
      /* silent */
    }
  }

  async function load() {
    setLoading(true);
    try {
      const r = await auditApi.list({
        page,
        pageSize,
        from: from || undefined,
        to: to ? `${to}T23:59:59` : undefined,
        action: (action as AuditAction) || undefined,
        entityType: entityType || undefined,
        userId: userId || undefined,
        q: q || undefined,
      });
      setItems(r.items);
      setTotal(r.total);
      setTotalPages(r.totalPages);
    } catch (err) {
      toast({
        title: "Erro ao carregar logs",
        description: getApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  function applyFilters() {
    setPage(1);
    load();
  }

  function clearFilters() {
    setFrom(thirtyDaysAgo());
    setTo(today());
    setAction("");
    setEntityType("");
    setUserId("");
    setQ("");
    setPage(1);
    setTimeout(load, 0);
  }

  function quick(days: number) {
    const t = new Date();
    const f = new Date();
    f.setDate(f.getDate() - days);
    setFrom(f.toISOString().slice(0, 10));
    setTo(t.toISOString().slice(0, 10));
    setPage(1);
    setTimeout(load, 0);
  }

  const actionsList = useMemo<AuditAction[]>(
    () => (filtersMeta?.actions ?? Object.keys(ACTION_LABEL) as AuditAction[]),
    [filtersMeta]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria"
        description="Histórico de ações sensíveis realizadas no sistema"
        icon={ShieldCheck}
      />

      {/* Filtros */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Filter className="h-4 w-4" /> Filtros
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => quick(1)}>
              Hoje
            </Button>
            <Button variant="outline" size="sm" onClick={() => quick(7)}>
              7 dias
            </Button>
            <Button variant="outline" size="sm" onClick={() => quick(30)}>
              30 dias
            </Button>
            <Button variant="outline" size="sm" onClick={() => quick(90)}>
              90 dias
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <Label>De</Label>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div>
              <Label>Até</Label>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <div>
              <Label>Ação</Label>
              <Select
                value={action}
                onChange={(e) => setAction(e.target.value)}
              >
                <option value="">Todas</option>
                {actionsList.map((a) => (
                  <option key={a} value={a}>
                    {ACTION_LABEL[a]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Entidade</Label>
              <Select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
              >
                <option value="">Todas</option>
                {filtersMeta?.entityTypes.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Usuário</Label>
              <Select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                <option value="">Todos</option>
                {filtersMeta?.users.map((u) => (
                  <option key={u.id ?? ""} value={u.id ?? ""}>
                    {u.name ?? u.email ?? u.id}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Buscar</Label>
              <Input
                placeholder="mensagem, e-mail, ID…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyFilters()}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={clearFilters}>
              Limpar
            </Button>
            <Button onClick={applyFilters} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Aplicar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="Nenhum log encontrado"
              description="Ajuste os filtros ou aguarde a ocorrência de novos eventos."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[170px]">Data/Hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Entidade</TableHead>
                  <TableHead>Mensagem</TableHead>
                  <TableHead className="w-[60px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((it) => (
                  <TableRow key={it.id}>
                    <TableCell className="font-mono text-xs">
                      {formatDateTime(it.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {it.userName ?? (
                          <span className="text-muted-foreground italic">
                            sistema/anônimo
                          </span>
                        )}
                      </div>
                      {it.userEmail && (
                        <div className="text-xs text-muted-foreground">
                          {it.userEmail}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ACTION_COLOR[it.action]}`}
                      >
                        {ACTION_LABEL[it.action]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{it.entityType}</div>
                      {it.entityLabel && (
                        <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {it.entityLabel}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm max-w-md truncate">
                        {it.message ?? (
                          <span className="text-muted-foreground italic">
                            —
                          </span>
                        )}
                      </div>
                      {it.ipAddress && (
                        <div className="text-[10px] text-muted-foreground">
                          IP {it.ipAddress}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetail(it)}
                        title="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <div className="text-muted-foreground">
            {total} {total === 1 ? "registro" : "registros"} no total
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span>
              Página {page} de {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Detalhe */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalhes do log</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-muted-foreground text-xs">
                    Data/Hora
                  </div>
                  <div className="font-mono">
                    {formatDateTime(detail.createdAt)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground text-xs">Ação</div>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ACTION_COLOR[detail.action]}`}
                  >
                    {ACTION_LABEL[detail.action]}
                  </span>
                </div>
                <div>
                  <div className="text-muted-foreground text-xs">Usuário</div>
                  <div>
                    {detail.userName ?? "—"}
                    {detail.userEmail && (
                      <span className="text-muted-foreground">
                        {" "}
                        ({detail.userEmail})
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground text-xs">Entidade</div>
                  <div>
                    {detail.entityType}
                    {detail.entityLabel && ` — ${detail.entityLabel}`}
                  </div>
                  {detail.entityId && (
                    <div className="text-xs text-muted-foreground font-mono">
                      ID: {detail.entityId}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-muted-foreground text-xs">IP</div>
                  <div className="font-mono">{detail.ipAddress ?? "—"}</div>
                </div>
                <div>
                  <div className="text-muted-foreground text-xs">
                    User Agent
                  </div>
                  <div className="text-xs truncate" title={detail.userAgent ?? ""}>
                    {detail.userAgent ?? "—"}
                  </div>
                </div>
              </div>

              {detail.message && (
                <div>
                  <div className="text-muted-foreground text-xs mb-1">
                    Mensagem
                  </div>
                  <div className="bg-muted p-2 rounded text-sm">
                    {detail.message}
                  </div>
                </div>
              )}

              {detail.before !== null && detail.before !== undefined && (
                <div>
                  <div className="text-muted-foreground text-xs mb-1">
                    Antes
                  </div>
                  <pre className="bg-muted p-2 rounded text-xs overflow-auto max-h-60">
                    {JSON.stringify(detail.before, null, 2)}
                  </pre>
                </div>
              )}
              {detail.after !== null && detail.after !== undefined && (
                <div>
                  <div className="text-muted-foreground text-xs mb-1">
                    Depois
                  </div>
                  <pre className="bg-muted p-2 rounded text-xs overflow-auto max-h-60">
                    {JSON.stringify(detail.after, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
