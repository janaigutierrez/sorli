"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GearIcon, HomeIcon, UserIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export function NavLinks({ profileHref }: { profileHref: string }) {
  const pathname = usePathname();

  const links = [
    { href: "/inici", label: "Inici", icon: HomeIcon, isActive: pathname === "/inici" },
    {
      href: profileHref,
      label: "El meu perfil",
      icon: UserIcon,
      isActive: pathname === profileHref || pathname.startsWith(`${profileHref}/`),
    },
    { href: "/ajustos", label: "Ajustos", icon: GearIcon, isActive: pathname === "/ajustos" },
  ];

  return (
    <nav aria-label="Principal" className="ml-auto flex items-center">
      {links.map(({ href, label, icon: Icon, isActive }) => (
        <Link
          key={href}
          href={href}
          title={label}
          aria-label={label}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex h-[30px] items-center gap-1.5 px-2 text-sm font-bold text-white no-underline hover:bg-sorli-700 hover:no-underline",
            isActive && "bg-sorli-700",
          )}
        >
          <Icon />
          {/* El nom només a pantalles amples; al mòbil, només la icona */}
          <span className="hidden md:inline">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
