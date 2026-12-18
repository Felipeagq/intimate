import { requerirAdmin } from "@/server/admin-session";
import {
  desgloseModulos,
  embudoActivacion,
  esRango,
  hoyDelPanel,
  indicadores,
  panoramaDeParejas,
  retencionPorCohorte,
  serieDiaria,
  type Rango,
} from "@/server/modules/estadisticas";
import { resumenCorreos } from "@/server/modules/sistema";
import { contarPendientes } from "@/server/modules/soporte";
import { VistaDashboard } from "./dashboard-vista";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ rango?: string | string[] }>;
}) {
  const sesion = await requerirAdmin();
  const { rango: pedido } = await searchParams;

  const n = Number(Array.isArray(pedido) ? pedido[0] : pedido);
  const rango: Rango = esRango(n) ? n : 30;
  const hoy = hoyDelPanel();

  // La serie cubre dos periodos: el actual y el anterior, para compararlos.
  const [serie, panorama, cohortes, modulos, correos, bandeja] = await Promise.all([
    serieDiaria(rango * 2, hoy),
    panoramaDeParejas(hoy),
    retencionPorCohorte(8, hoy),
    desgloseModulos(hoy),
    resumenCorreos(7),
    // El rol lectura no ve la bandeja: tampoco se le avisa de ella.
    sesion.rol === "lectura"
      ? Promise.resolve({ nuevos: 0, urgentes: 0 })
      : contarPendientes(),
  ]);

  const [ind, embudo] = await Promise.all([
    indicadores(rango, serie, hoy),
    embudoActivacion(panorama.rachas),
  ]);

  return (
    <VistaDashboard
      rango={rango}
      serie={serie}
      ind={ind}
      panorama={panorama}
      embudo={embudo}
      cohortes={cohortes}
      modulos={modulos}
      correosFallidos={correos.fallidos}
      reportesUrgentes={bandeja.urgentes}
      puedeVerListados={sesion.rol !== "lectura"}
    />
  );
}
