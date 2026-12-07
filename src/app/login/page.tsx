"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LockKeyhole, Mail, Eye, EyeOff, ArrowRight, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

export default function Login(){
 const [show,setShow]=useState(false), [email,setEmail]=useState(""), [password,setPassword]=useState("");
 const [error,setError]=useState(""), [busy,setBusy]=useState(false); const router=useRouter(); const {acceptSession}=useAuth();
 async function submit(e:React.FormEvent){e.preventDefault();setError("");setBusy(true);try{const data=await api.login(email,password);acceptSession(data.user,data.csrf_token);router.replace(data.user.must_change_password?"/change-password":"/");}catch(err){setError(err instanceof Error?err.message:"Connexion impossible.");}finally{setBusy(false);}}
 return <main className="login-page"><div className="login-brand"><Image src="/codex-logo.webp" alt="Codex Club" width={180} height={80}/><span>CLUB MANAGEMENT</span></div><section className="login-card"><div className="login-heading"><div className="eyebrow">BIENVENUE</div><h1>Connectez-vous</h1><p>Accédez à votre espace de gestion du club.</p></div><form onSubmit={submit}><label>Adresse e-mail</label><div className="input-wrap"><Mail size={17}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="nom@exemple.com" autoComplete="username"/></div><label>Mot de passe</label><div className="input-wrap"><LockKeyhole size={17}/><input type={show?"text":"password"} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Votre mot de passe" autoComplete="current-password"/><button type="button" onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>{error&&<p className="form-error"><AlertCircle size={15}/>{error}</p>}<div className="login-options"><span className="remember">Connexion sécurisée</span><Link href="/forgot-password">Mot de passe oublié ?</Link></div><button className="primary-btn login-submit" type="submit" disabled={busy}>{busy?"Connexion...":"Se connecter"} <ArrowRight size={17}/></button></form><div className="login-foot">Accès réservé aux membres autorisés du Codex Club.</div></section><div className="login-copyright">© 2026 Codex Club · Université Ibn Tofail</div></main>;
}
