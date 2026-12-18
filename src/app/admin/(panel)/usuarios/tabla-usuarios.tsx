import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { CuentaPanel } from "@/server/modules/admin";
import { AccionesFila } from "./acciones-fila";
import { EncabezadoOrdenable } from "../lista-ui";

const TONO: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  activa: "success",
  suspendida: "warning",
  "eliminación pendiente": "danger",
};

export function TablaUsuarios({
  filas,
  orden,
  dir,
  hrefDe,
  puedeOperar,
}: {
  filas: CuentaPanel[];
  orden: string | undefined;
  dir: "asc" | "desc" | undefined;
  hrefDe: (orden: string, dir: "asc" | "desc") => string;
  puedeOperar: boolean;
}) {
  return (
    <Card flat className="mt-4 overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Cuentas de usuario</caption>
          <thead className="border-ink-700/10 border-b dark:border-white/10">
            <tr className="text-muted text-left">
              <EncabezadoOrdenable
                etiqueta="Correo"
                clave="correo"
                orden={orden}
                dir={dir}
                hrefDe={hrefDe}
              />
              <th scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                Estado
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                Pareja
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                <span title="Días de los últimos 30 en que registró oración">
                  Activo (30 d)
                </span>
              </th>
              <EncabezadoOrdenable
                etiqueta="Último acceso"
                clave="acceso"
                orden={orden}
                dir={dir}
                hrefDe={hrefDe}
              />
              <EncabezadoOrdenable
                etiqueta="Creada"
                clave="creada"
                porDefecto
                orden={orden}
                dir={dir}
                hrefDe={hrefDe}
              />
              <th scope="col" className="px-4 py-2.5">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((c) => (
              <tr
                key={c.id}
                className="border-ink-700/8 border-b last:border-0 dark:border-white/8"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/usuarios/${c.id}`}
                    className="hover:text-accent cursor-pointer font-medium transition-colors duration-200"
                  >
                    {c.email}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={TONO[c.estado] ?? "neutral"}>{c.estado}</Badge>
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">{c.pareja}</td>
                <td className="text-muted px-4 py-3 whitespace-nowrap tabular-nums">
                  {c.diasActivos30}
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">
                  {c.ultimoAcceso ? formatDate(c.ultimoAcceso) : "nunca"}
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">
                  {formatDate(c.creada, { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3">
                  {puedeOperar && (
                    <AccionesFila id={c.id} email={c.email} estado={c.estado} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
