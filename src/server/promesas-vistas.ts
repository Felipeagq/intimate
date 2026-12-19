import { cookies } from "next/headers";

/**
 * Hasta cuándo vio esta persona las promesas que le comparte su pareja, para
 * avisarle solo de lo nuevo. Vive en una cookie de este navegador y no en la
 * base: es una marca de "ya lo miré", no un dato de la pareja, y así no hace
 * falta una tabla más. Lleva el id de la persona para que dos cuentas en el
 * mismo aparato no se pisen la marca.
 */
const NOMBRE = "promesas_vistas";

export async function leerPromesasVistas(userId: string): Promise<Date | null> {
  const valor = (await cookies()).get(NOMBRE)?.value;
  if (!valor) return null;
  const [id, ms] = valor.split(":");
  const t = Number(ms);
  return id === userId && Number.isFinite(t) ? new Date(t) : null;
}

export async function guardarPromesasVistas(userId: string) {
  (await cookies()).set(NOMBRE, `${userId}:${Date.now()}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
