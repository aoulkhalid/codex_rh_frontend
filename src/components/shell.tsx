"use client";
import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { useAuth } from "./auth-provider";

export function Shell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  const { loading, user } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  if (loading) return <div className="loading-screen">Chargement de ClubRH...</div>;
  if (!user) return null;
  return (
    <div className="app-shell">
      <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
      {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} />}
      <main className="main-area">
        <Header title={title} subtitle={subtitle} onMenu={() => setNavOpen(true)} />
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
