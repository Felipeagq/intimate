import { PageHeader } from "@/components/ui/page-header";
import { ZonaDelicada } from "../zona-delicada";
import { contextoApp } from "@/server/session";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Pareja y cuenta" };

export default async function CuentaPage() {
  const ctx = await contextoApp();

  return (
    <div>
      <PageHeader
        volver={{ href: "/ajustes", etiqueta: "Ajustes" }}
        title="Pareja y cuenta"
      />

      <div className="max-w-2xl">
        <ZonaDelicada
          nombrePareja={ctx.pareja?.parejaNombre ?? null}
          vinculadaEn={ctx.pareja ? formatDate(ctx.pareja.vinculadaEn) : null}
        />
      </div>
    </div>
  );
}
