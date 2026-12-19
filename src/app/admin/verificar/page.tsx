import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { obtenerSesionAdmin } from "@/server/admin-session";
import { mfaAdminObligatorio } from "@/server/modules/ajustes-panel";
import { VerificarForm } from "./verificar-form";

export const metadata = { title: "Verificación" };

// Depende de un ajuste de la base de datos: si se prerenderizara, el resultado
// del build quedaría congelado y el interruptor de Configuración no valdría.
export const dynamic = "force-dynamic";

export default async function VerificarPage() {
  // Sin segundo factor no hay nada que verificar.
  if (!(await mfaAdminObligatorio())) redirect("/admin/entrar");

  // Con la sesión ya completa no hay nada que verificar.
  const sesion = await obtenerSesionAdmin();
  if (sesion?.dobleFactorActivo) redirect("/admin");

  return (
    <AdminShell nota="¿Perdiste el dispositivo? Usa uno de tus códigos de respaldo.">
      <VerificarForm />
    </AdminShell>
  );
}
