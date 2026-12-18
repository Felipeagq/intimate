import { AjustesView } from "./ajustes-view";
import { contextoApp } from "@/server/session";

export const metadata = { title: "Ajustes" };

export default async function AjustesPage() {
  const ctx = await contextoApp();

  return (
    <AjustesView
      nombre={ctx.nombreCompleto}
      email={ctx.email}
      fotoUrl={ctx.fotoUrl}
      nombrePareja={ctx.pareja?.parejaNombre ?? null}
    />
  );
}
