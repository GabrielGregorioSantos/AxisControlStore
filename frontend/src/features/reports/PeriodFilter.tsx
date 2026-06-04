import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

function firstDayOfMonth() {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
function lastMonthRange() {
  const d = new Date();
  d.setMonth(d.getMonth() - 1, 1);
  const start = d.toISOString().slice(0, 10);
  d.setMonth(d.getMonth() + 1, 0);
  const end = d.toISOString().slice(0, 10);
  return { start, end };
}
function lastNDaysFrom(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

type Props = {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  extraRight?: React.ReactNode;
};

export function PeriodFilter({ from, to, onChange, extraRight }: Props) {
  return (
    <Card className="mb-4">
      <CardContent className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mr-2">
            <Filter className="h-4 w-4" />
            <span className="font-medium">Período</span>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">De</Label>
            <Input
              type="date"
              value={from}
              onChange={(e) => onChange(e.target.value, to)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Até</Label>
            <Input
              type="date"
              value={to}
              onChange={(e) => onChange(from, e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onChange(firstDayOfMonth(), today())}
            >
              Este mês
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const { start, end } = lastMonthRange();
                onChange(start, end);
              }}
            >
              Mês passado
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onChange(lastNDaysFrom(30), today())}
            >
              30d
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onChange(lastNDaysFrom(90), today())}
            >
              90d
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onChange(lastNDaysFrom(365), today())}
            >
              1 ano
            </Button>
          </div>
          {extraRight && <div className="lg:ml-auto">{extraRight}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

export { firstDayOfMonth, today };
