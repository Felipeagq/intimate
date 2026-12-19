"use server";

import { z } from "zod";
import { ejecutarConAuditoria } from "@/server/accion-admin";
import { guardarMfaAdminObligatorio } from "@/server/modules/ajustes-panel";

/**
 * Enciende o apaga el segundo factor para todo el equipo. Solo un admin: es el
 * ajuste que decide con cuánta protección se entra al panel. El evento queda en
 * auditoría con quién lo cambió y cuándo.
 */
export async function cambiarSegundoFactor(obligatorio: boolean) {
  const valor = z.boolean().parse(obligatorio);

  return ejecutarConAuditoria(
    ["admin"],
    valor ? "config.mfa_activar" : "config.mfa_desactivar",
    "segundo_factor",
    async () => {
      await guardarMfaAdminObligatorio(valor);
    },
    ["/admin/configuracion", "/admin/sistema"],
  );
}
