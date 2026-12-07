"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Menu, Moon, Sun, LogOut, CheckCheck } from "lucide-react";
import { useAuth } from "./auth-provider";
import { api } from "@/lib/api";
import type { Notif } from "@/lib/types";
import { fmtDateTime } from "@/lib/roles";

export function Header({ title, subtitle, onMenu }: { title: string; subtitle: string; onMenu: () => void }) {
  const { user, signOut } = useAuth();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ unread: number; items: Notif[] }>({ unread: 0, items: [] });
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, []);
  const loadNotifs = useCallback(() => { api.notifications().then(setData).catch(() => {}); }, []);
  useEffect(() => { loadNotifs(); const t = setInterval(loadNotifs, 60000); return () => clearInterval(t); }, [loadNotifs]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("clubrh-theme", next); } catch { /* private mode */ }
    setDark(!dark);
  }
  async function read(n: Notif) { if (!n.is_read) { await api.readNotification(n.id).catch(() => {}); loadNotifs(); } }
  async function readAll() { await api.readAllNotifications().catch(() => {}); loadNotifs(); }

  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="mobile-menu" aria-label="Menu" onClick={onMenu}><Menu size={20} /></button>
        <div><h1>{title}</h1><p>{subtitle}</p></div>
      </div>
      <div className="topbar-actions">
        <button className="icon-btn" aria-label="Changer le thème" onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        <div className="notif-wrap" ref={box}>
          <button className="icon-btn notification" aria-label={`Notifications (${data.unread} non lues)`} onClick={() => { setOpen(!open); if (!open) loadNotifs(); }}>
            <Bell size={18} />{data.unread > 0 && <span className="notif-badge">{data.unread > 9 ? "9+" : data.unread}</span>}
          </button>
          {open && (
            <div className="notif-panel" role="menu">
              <div className="notif-head"><b>Notifications</b>{data.unread > 0 && <button className="text-action" onClick={readAll}><CheckCheck size={14} /> Tout marquer comme lu</button>}</div>
              {data.items.length === 0 && <p className="state-message">Aucune notification.</p>}
              {data.items.map((n) => (
                <button key={n.id} className={`notif-item${n.is_read ? "" : " unread"}`} onClick={() => read(n)}>
                  <b>{n.title}</b><span>{n.message}</span><small>{fmtDateTime(n.created_at)}</small>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="top-user"><span className="top-user-name">{user?.full_name}</span>
          <button className="icon-btn" onClick={() => void signOut()} title="Déconnexion" aria-label="Déconnexion"><LogOut size={17} /></button></div>
      </div>
    </header>
  );
}
