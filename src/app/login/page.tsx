"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
    } else {
      window.location.href = "/dashboard";
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#020617] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-2xl p-8 space-y-6"
      >
        <div className="text-center space-y-2">
          <Link href="/" className="font-bold text-sky-600 text-xl tracking-tight">
            Viva+ Santos
          </Link>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 pt-2">
            Acessar o Sistema
          </h2>
          <p className="text-sm text-slate-500">
            Entre com seus dados para gerenciar seus projetos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">E-mail</label>
            <input 
              type="email" 
              placeholder="seu@email.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-200 hover:border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Senha</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-200 hover:border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none"
              required
            />
          </div>

          {errorMsg && (
            <p className="text-red-500 text-xs font-semibold text-center">
              {errorMsg === "Invalid login credentials" 
                ? "E-mail ou senha incorretos." 
                : errorMsg}
            </p>
          )}

          <button 
            type="submit" 
            className="w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-3 rounded-xl transition shadow-md"
          >
            Entrar
          </button>
        </form>

        <div className="text-center text-sm text-slate-500">
          Não tem uma conta? <span className="text-sky-600 hover:underline cursor-pointer">Solicitar Acesso</span>
        </div>
      </motion.div>
    </div>
  );
}
