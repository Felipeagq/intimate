import Link from "next/link";
import { ChevronRight, HeartHandshake, LifeBuoy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { FilaEnlace } from "@/components/ui/fila-enlace";
import { PageHeader } from "@/components/ui/page-header";
import { CerrarSesion } from "./cerrar-sesion";

/**
 * Ajustes como una lista corta que lleva a cada tema. Antes era una página de
 * ocho tarjetas en la que había que desplazarse para encontrar cualquier cosa.
 */
export function AjustesView({
  nombre,
  email,
  fotoUrl,
  nombrePareja,
}: {
  nombre: string;
  email: string;
  fotoUrl: string | null;
  nombrePareja: string | null;
}) {
  return (
    <div>
      <PageHeader title="Ajustes" />

      <div className="space-y-4">
        <Link href="/ajustes/perfil" className="block cursor-pointer">
          <Card interactive className="flex items-center gap-4 p-4">
            <Avatar url={fotoUrl} nombre={nombre || email} tamano="lg" />
            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-xl">{nombre || email}</p>
              <p className="text-muted truncate text-sm">{email}</p>
              <p className="text-muted mt-0.5 truncate text-xs">
                Foto, nombre y zona horaria
              </p>
            </div>
            <ChevronRight className="text-muted size-4 shrink-0" aria-hidden />
          </Card>
        </Link>

        <Card className="p-2">
          <FilaEnlace
            href="/ajustes/cuenta"
            icono={HeartHandshake}
            titulo="Pareja y cuenta"
            detalle={
              nombrePareja
                ? `Vinculada con ${nombrePareja}. Desvincular o eliminar la cuenta.`
                : "Sin pareja vinculada. Eliminar la cuenta."
            }
          />
          <FilaEnlace
            href="/ajustes/ayuda"
            icono={LifeBuoy}
            titulo="Ayuda"
            detalle="Una duda, un problema o algo que te preocupa."
          />
        </Card>

        <CerrarSesion />

        <p className="text-muted flex justify-center gap-5 pt-1 text-sm">
          <Link
            href="/privacidad"
            className="hover:text-foreground inline-flex min-h-11 cursor-pointer items-center underline"
          >
            Privacidad
          </Link>
          <Link
            href="/terminos"
            className="hover:text-foreground inline-flex min-h-11 cursor-pointer items-center underline"
          >
            Términos
          </Link>
        </p>
      </div>
    </div>
  );
}
