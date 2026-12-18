import { redirect } from "next/navigation";

export default async function SoporteCuentaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/admin/usuarios/${encodeURIComponent(id)}`);
}
