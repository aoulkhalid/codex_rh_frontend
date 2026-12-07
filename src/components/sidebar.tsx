"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Star, ClipboardList, Layers3, ChartNoAxesCombined, Settings, ShieldCheck, History, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "./auth-provider";
import { isAdmin, isPresident, initials } from "@/lib/roles";

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const path = usePathname();
  const { user } = useAuth();
  const admin = isAdmin(user);
  const links = [
    { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
    ...(admin ? [{ href: "/members", label: "Gestion des membres", icon: Users }] : []),
    ...(isPresident(user) ? [{ href: "/bureau", label: "Gestion du Bureau", icon: Landmark }] : []),
    { href: "/evaluations", label: admin ? "Évaluations" : "Mes évaluations", icon: Star },
    { href: "/tasks", label: "Tâches", icon: ClipboardList },
    { href: "/cells", label: "Cellules", icon: Layers3 },
    ...(admin ? [{ href: "/reports", label: "Rapports", icon: ChartNoAxesCombined }, { href: "/audit", label: "Historique", icon: History }] : []),
    { href: "/settings", label: "Paramètres", icon: Settings },
  ];
  return (
    <aside className={cn("sidebar", open && "open")}>
      <div className="brand">
        <div className="logo-wrap"><Image src="/codex-logo.webp" alt="Codex" width={118} height={55} priority /></div>
        <span className="brand-caption">ESPACE CLUBRH</span>
      </div>
      <div className="club-switch"><div className="club-mark">C</div><div><b>Codex Club</b><small>Université Ibn Tofail</small></div></div>
      <div className="nav-label">MENU PRINCIPAL</div>
      <nav className="nav-list">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onNavigate} className={cn("nav-link", (href === "/" ? path === "/" : path.startsWith(href)) && "active")}>
            <Icon size={18} /><span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="secure-card"><ShieldCheck size={19} /><div><b>Espace sécurisé</b><small>Accès selon votre rôle</small></div></div>
        <div className="profile-mini">
          <div className="avatar avatar-purple">{user ? initials(user.full_name) : ""}</div>
          <div className="profile-text"><b>{user?.full_name}</b><small>{user?.role_label}</small></div><span className="online-dot" />
        </div>
      </div>
    </aside>
  );
}
