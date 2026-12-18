import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { requerirAdmin } from "@/server/admin-session";
import { ORDEN_PAREJAS, listarParejas, resumenDeParejas } from "@/server/modules/admin";
import { TarjetasParejas, type ParejaTarjeta } from "./tarjetas-parejas";
import { urlsDeFotos } from "@/server/modules/almacenamiento";
import { registrarConsultaParejas } from "@/actions/admin";
import { ETIQUETA_ACTIVIDAD, panoramaDeParejas, type Actividad } from "@/server/modules/estadisticas";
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

export const metadata = { title: "Parejas" };

const BASE = "/admin/parejas";

const ESTADOS = ["activa", "archivada"] as const;
const ACTIVIDADES = ["al_dia", "en_riesgo", "inactiva"] as const satisfies readonly Actividad[];

export default async function ParejasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requerirAdmin(["admin", "soporte"]);
  const sp = await searchParams;

  const q = textoDe(sp.q);
  // Filtrar por actividad solo tiene sentido entre las activas.
  const actividad = unoDe(sp.actividad, ACTIVIDADES);
  const estado = actividad ? "activa" : unoDe(sp.estado, ESTADOS);
  const orden = unoDe(sp.orden, ORDEN_PAREJAS);

  const actuales: Parametros = {
    q,
    estado,
    actividad,
    orden,
    pagina: String(paginaDe(sp.pagina)),
  };
  const hrefCon = (cambios: Parametros) => enlace(BASE, actuales, cambios);

  const [lista, panorama, resumen] = await Promise.all([
    listarParejas({ q, estado, actividad, orden, pagina: paginaDe(sp.pagina) }),
    panoramaDeParejas(),
    resumenDeParejas(),
  ]);

  // Las fotos son de las personas: mirarlas queda registrado, y cada enlace
  // se firma para una hora. Solo se firman las de esta página.
  if (lista.filas.length > 0) await registrarConsultaParejas();
  const enlaces = await urlsDeFotos(lista.filas.flatMap((p) => [p.a.foto, p.b.foto]));
  const tarjetas: ParejaTarjeta[] = lista.filas.map((p, i) => ({
    ...p,
    a: { id: p.a.id, email: p.a.email, fotoUrl: enlaces[i * 2] },
    b: { id: p.b.id, email: p.b.email, fotoUrl: enlaces[i * 2 + 1] },
  }));

  const total = resumen.total;
  const hayFiltros = Boolean(q || estado || actividad);

  return (
    <div>
      <PageHeader
        title="Parejas"
        description="Parejas vinculadas y qué tan seguido coinciden. Se ven correos, fotos de perfil, fechas y rachas; nada de lo que escriben juntos."
      />

      {total === 0 ? (
        <EmptyState
          flat
          icon={HeartHandshake}
          titulo="Todavía no hay parejas"
          descripcion="Cuando dos personas se vinculen con un código de invitación, aparecerán aquí."
        />
      ) : (
        <>
          <div className="space-y-3">
            <Buscador
              accion={BASE}
              valor={q ?? ""}
              etiqueta="Buscar pareja por el correo de cualquiera de los dos"
              placeholder="Buscar por correo de cualquiera de los dos"
              conservar={actuales}
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Filtro
                titulo="Estado"
                actual={estado}
                hrefDe={(v) => hrefCon({ estado: v, actividad: undefined })}
                opciones={[
                  { valor: undefined, etiqueta: "Todas", cantidad: total },
                  { valor: "activa", etiqueta: "Activas", cantidad: resumen.activas },
                  { valor: "archivada", etiqueta: "Archivadas", cantidad: resumen.archivadas },
                ]}
              />
              <Filtro
                titulo="Actividad"
                actual={actividad}
                hrefDe={(v) => hrefCon({ actividad: v })}
                opciones={[
                  { valor: undefined, etiqueta: "Todas" },
                  ...ACTIVIDADES.map((a) => ({
                    valor: a,
                    etiqueta: ETIQUETA_ACTIVIDAD[a],
                    cantidad: panorama.actividad[a],
                  })),
                ]}
              />
              <Filtro
                titulo="Orden"
                actual={orden}
                hrefDe={(v) => hrefCon({ orden: v })}
                opciones={[
                  { valor: undefined, etiqueta: "Más recientes" },
                  { valor: "ultimo", etiqueta: "Última vez juntos" },
                  { valor: "dias", etiqueta: "Más días juntos" },
                ]}
              />
            </div>
          </div>

          {lista.filas.length === 0 ? (
            <Card flat className="mt-4 p-8 text-center">
              <p className="text-muted">
                Ninguna pareja coincide con {q ? `“${q}”` : "estos filtros"}.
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
              <TarjetasParejas filas={tarjetas} />

              <Paginacion
                pagina={lista.pagina}
                porPagina={lista.porPagina}
                total={lista.total}
                hrefDe={(n) => hrefCon({ pagina: String(n) })}
              />
            </>
          )}

          <p className="text-muted mt-4 text-sm leading-relaxed">
            Un día cuenta cuando los dos registraron oración. Al día: coincidieron hoy o
            ayer. En riesgo: de 2 a 6 días sin coincidir. Sin actividad: 7 días o más.
          </p>
        </>
      )}
    </div>
  );
}
