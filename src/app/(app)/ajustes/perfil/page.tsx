import { Mail } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SubirFoto } from "@/components/subir-foto";
import { EditarPerfil } from "../editar-perfil";
import { SelectorZona } from "../selector-zona";
import { contextoApp } from "@/server/session";
import { desfaseDe, listarZonas } from "@/server/modules/zona";

export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const ctx = await contextoApp();

  // La lista sale del servidor y no del navegador: si cada uno armara la
  // suya, podrían diferir y React avisaría de un desajuste al hidratar.
  const opcionesZona = listarZonas().map((z) => ({
    valor: z,
    etiqueta: `${z.replaceAll("_", " ")} (${desfaseDe(z)})`,
  }));

  return (
    <div>
      <PageHeader
        volver={{ href: "/ajustes", etiqueta: "Ajustes" }}
        title="Perfil"
        description="Tu foto y tu nombre son lo que ve tu pareja en el espacio de los dos."
      />

      <div className="max-w-2xl space-y-4">
        <Card className="p-5 sm:p-6">
          <SubirFoto urlActual={ctx.fotoUrl} nombre={ctx.nombre} />

          <div className="border-ink-700/10 mt-6 border-t pt-6 dark:border-white/10">
            <EditarPerfil
              nombreInicial={ctx.nombreCompleto}
              telefonoInicial={ctx.telefono}
            />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <dl className="text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted flex items-center gap-2">
                <Mail className="size-4" aria-hidden />
                Correo
              </dt>
              <dd className="min-w-0 truncate font-medium">{ctx.email}</dd>
            </div>
          </dl>

          <div className="border-ink-700/10 mt-5 border-t pt-5 dark:border-white/10">
            <SelectorZona zonaActual={ctx.zona} opciones={opcionesZona} />
          </div>
        </Card>
      </div>
    </div>
  );
}
