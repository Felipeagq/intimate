import { LogoMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { VersionPanel } from "@/components/version-panel";

/** Marco de las pantallas de acceso del panel, fuera del shell con menú. */
export function AdminShell({
  children,
  nota,
}: {
  children: React.ReactNode;
  nota?: string;
}) {
  return (
    <div className="admin-ui bg-background text-foreground flex min-h-dvh flex-col p-4 text-sm">
      <main className="grid flex-1 place-items-center">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-2.5">
            <LogoMark className="size-7" />
            <span className="text-[0.9375rem] font-semibold">Intimate</span>
            <Badge tone="neutral" className="text-[0.6rem]">
              Panel
            </Badge>
          </div>

          {children}

          {nota && (
            <p className="text-muted mt-6 text-center text-xs leading-relaxed">
              {nota}
            </p>
          )}
        </div>
      </main>

      <footer className="pt-6 pb-1">
        <VersionPanel className="text-muted text-center" />
      </footer>
    </div>
  );
}
