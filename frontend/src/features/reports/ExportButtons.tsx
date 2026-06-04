import { useState } from "react";
import { FileDown, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { downloadReport } from "./api";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  endpoint: string;
  filename: string;
  params: Record<string, string | number | undefined>;
};

export function ExportButtons({ endpoint, filename, params }: Props) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<"csv" | "pdf" | null>(null);

  async function handleExport(format: "csv" | "pdf") {
    setBusy(format);
    try {
      await downloadReport(endpoint, { ...params, format }, filename);
      toast({ title: "Exportado com sucesso", variant: "success" });
    } catch (err) {
      toast({
        title: "Erro ao exportar",
        description: getApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        onClick={() => handleExport("csv")}
        disabled={busy !== null}
      >
        {busy === "csv" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileDown className="h-4 w-4" />
        )}
        CSV
      </Button>
      <Button
        variant="outline"
        onClick={() => handleExport("pdf")}
        disabled={busy !== null}
      >
        {busy === "pdf" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileText className="h-4 w-4" />
        )}
        PDF
      </Button>
    </div>
  );
}
