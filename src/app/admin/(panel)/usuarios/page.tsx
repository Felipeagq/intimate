import Link from "next/link";
import { EyeOff, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { requerirAdmin } from "@/server/admin-session";
import {
  ESTADOS_CUENTA,
  ORDEN_USUARIOS,
  listarUsuarios,
  resumenDeUsuarios,
} from "@/server/modules/admin";
import { TablaUsuarios } from "./tabla-usuarios";
import {
  Buscador,
  Filtro,
  Paginacion,
  enlace,
  paginaDe,
  textoDe,
  unoDe,
  type Parametros,
} from "../lista-ui";

export const metadata = { title: "Usuarios" };

const BASE = "/admin/usuarios";

const PAREJAS = ["con", "sin"] as const;
const SENTIDOS = ["asc", "desc"] as const;

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sesion = await requerirAdmin(["admin", "soporte"]);
  const sp = await searchParams;

  const q = textoDe(sp.q);
  const estado = unoDe(sp.estado, ESTADOS_CUENTA);
  const pareja = unoDe(sp.pareja, PAREJAS);
  const orden = unoDe(sp.orden, ORDEN_USUARIOS);
  const dir = unoDe(sp.dir, SENTIDOS);

  const actuales: Parametros = {
    q,
    estado,
    pareja,
    orden,
    dir,
    pagina: String(paginaDe(sp.pagina)),
  };
  const hrefCon = (cambios: Parametros) => enlace(BASE, actuales, cambios);

  const [lista, resumen] = await Promise.all([
    listarUsuarios({ q, estado, pareja, orden, dir, pagina: paginaDe(sp.pagina) }),
    resumenDeUsuarios(),
  ]);

  const hayFiltros = Boolean(q || estado || pareja);

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description="Las cuentas de la app: su estado y su actividad, nunca lo que escribieron. Los mensajes que envían al equipo están en la Bandeja."
      />

      {resumen.total === 0 ? (
        <EmptyState
          flat
          icon={Users}
          titulo="Todavía no hay cuentas"
          descripcion="Cuando alguien se registre en la app, aparecerá aquí con su estado y su último acceso."
        />
      ) : (
        <>
          <div className="space-y-3">
            <Buscador
              accion={BASE}
              valor={q ?? ""}
              etiqueta="Buscar cuenta por correo"
              placeholder="Buscar por correo"
              conservar={actuales}
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Filtro
                titulo="Estado"
                actual={estado}
                hrefDe={(v) => hrefCon({ estado: v })}
                opciones={[
                  { valor: undefined, etiqueta: "Todas", cantidad: resumen.total },
                  { valor: "activa", etiqueta: "Activas", cantidad: resumen.activas },
                  { valor: "suspendida", etiqueta: "Suspendidas", cantidad: resumen.suspendidas },
                  {
                    valor: "eliminación pendiente",
                    etiqueta: "Por eliminar",
                    cantidad: resumen.porEliminar,
                  },
                ]}
              />
              <Filtro
                titulo="Pareja"
                actual={pareja}
                hrefDe={(v) => hrefCon({ pareja: v })}
                opciones={[
                  { valor: undefined, etiqueta: "Todas" },
                  { valor: "con", etiqueta: "Con pareja", cantidad: resumen.conPareja },
                  { valor: "sin", etiqueta: "Sin pareja", cantidad: resumen.sinPareja },
                ]}
              />
            </div>
          </div>

          {lista.filas.length === 0 ? (
            <Card flat className="mt-4 p-8 text-center">
              <p className="text-muted">
                Ninguna cuenta coincide con {q ? `“${q}”` : "estos filtros"}.
              </p>
              {hayFiltros && (
                <Link
                  href={BASE}
                  className="text-accent mt-2 inline-block cursor-pointer text-sm underline underline-offset-4"
                >
                  Quitar filtros
                </Link>
              )}
            </Card>
          ) : (
            <>
              <TablaUsuarios
                filas={lista.filas}
                orden={orden}
                dir={dir}
                hrefDe={(o, d) => hrefCon({ orden: o, dir: d })}
                puedeOperar={sesion.rol === "admin" || sesion.rol === "soporte"}
              />

              <Paginacion
                pagina={lista.pagina}
                porPagina={lista.porPagina}
                total={lista.total}
                hrefDe={(n) => hrefCon({ pagina: String(n) })}
              />
            </>
          )}

          <Card flat className="mt-4 flex items-start gap-3 p-5">
            <EyeOff className="text-accent mt-0.5 size-5 shrink-0" aria-hidden />
            <p className="text-muted text-sm leading-relaxed">
              Suspender una cuenta cierra sus sesiones abiertas de inmediato. Cada
              acción queda registrada en auditoría, con quién la hizo y cuándo.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
