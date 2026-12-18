import { redirect } from "next/navigation";

/** Soporte pasó a llamarse Usuarios: se conservan los enlaces viejos. */
export default async function SoportePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  redirect(q ? `/admin/usuarios?q=${encodeURIComponent(q)}` : "/admin/usuarios");
}
