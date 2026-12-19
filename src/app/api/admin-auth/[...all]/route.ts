import { authAdminActual } from "@/server/auth-admin";

export const runtime = "nodejs";

// Ruta distinta a la de la app a propósito: /api/auth es para usuarios,
// /api/admin-auth para el equipo. No comparten cookie ni tablas.
//
// La instancia se elige en cada petición: si el segundo factor es obligatorio
// o no es un ajuste de la base de datos, no de arranque.
const manejar = async (request: Request) =>
  (await authAdminActual()).handler(request);

export const GET = manejar;
export const POST = manejar;
export const PATCH = manejar;
export const PUT = manejar;
export const DELETE = manejar;
