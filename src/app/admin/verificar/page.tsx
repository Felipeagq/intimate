import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { obtenerSesionAdmin } from "@/server/admin-session";
import { mfaAdminObligatorio } from "@/server/env";
import { VerificarForm } from "./verificar-form";

export const metadata = { title: "Verificación" };

export default async function VerificarPage() {
  // Sin segundo factor no hay nada que verificar.
  if (!mfaAdminObligatorio) redirect("/admin/entrar");

  // Con la sesión ya completa no hay nada que verificar.
  const sesion = await obtenerSesionAdmin();
  if (sesion?.dobleFactorActivo) redirect("/admin");

  return (
    <AdminShell nota="¿Perdiste el dispositivo? Usa uno de tus códigos de respaldo.">
      <VerificarForm />
    </AdminShell>
  );
}
