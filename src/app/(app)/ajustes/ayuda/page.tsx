import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PedirAyuda } from "@/components/pedir-ayuda";
import { contextoApp } from "@/server/session";

export const metadata = { title: "Ayuda" };

export default async function AyudaPage() {
  const ctx = await contextoApp();

  return (
    <div>
      <PageHeader
        volver={{ href: "/ajustes", etiqueta: "Ajustes" }}
        title="Ayuda"
        description="Para una duda, un problema, o para reportar algo que te preocupa de tu relación o de la app."
      />

      <Card className="max-w-2xl p-5 sm:p-6">
        <PedirAyuda modo="sesion" emailCuenta={ctx.email} />
      </Card>
    </div>
  );
}
