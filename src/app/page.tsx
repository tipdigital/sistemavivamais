"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#020617] flex flex-col items-center justify-center p-6 space-y-12">
      {/* Navbar/Header */}
      <header className="fixed top-0 inset-x-0 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-8 z-50">
        <div className="font-bold text-xl tracking-tight text-sky-600">
          Viva+ Santos
        </div>
        <Link 
          href="/login" 
          className="bg-sky-600 hover:bg-sky-700 text-white font-medium px-4 py-2 rounded-lg transition shadow-sm"
        >
          Entrar
        </Link>
      </header>

      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl space-y-4 pt-24"
      >
        <span className="text-xs uppercase font-semibold tracking-wider text-sky-600 bg-sky-50 px-3 py-1 rounded-full">
          Portal da Cultura
        </span>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900">
          A Cultura de <span className="text-sky-600">Santos</span> Conectada com Você.
        </h1>
        <p className="text-lg text-slate-600 max-w-xl mx-auto">
          Gerencie editais, acompanhe projetos e descubra a agenda cultural de forma integrada e transparente.
        </p>
        
        <div className="mt-8 flex justify-center gap-4">
          <Link 
            href="/login" 
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-3 rounded-xl transition shadow-md hover:shadow-lg"
          >
            Acessar o Sistema
          </Link>
          <button className="border border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-semibold px-6 py-3 rounded-xl transition shadow-sm">
            Sobre o Projeto
          </button>
        </div>
      </motion.div>

      {/* Grid of Cards (Features) */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="grid md:grid-cols-3 gap-6 max-w-5xl w-full px-4"
      >
        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3 hover:shadow-md transition">
          <div className="w-10 h-10 bg-sky-50 text-sky-600 flex items-center justify-center rounded-xl font-bold">📄</div>
          <h3 className="font-bold text-lg text-slate-800">Editais & Fomento</h3>
          <p className="text-sm text-slate-600">
            Acompanhe a abertura de novos editais e inscreva suas propostas culturais de forma 100% digital.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3 hover:shadow-md transition">
          <div className="w-10 h-10 bg-sky-50 text-sky-600 flex items-center justify-center rounded-xl font-bold">📅</div>
          <h3 className="font-bold text-lg text-slate-800">Eventos & Agenda</h3>
          <p className="text-sm text-slate-600">
            Fique por dentro do calendário municipal e reserve espaços físicos sem conflito de horários.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3 hover:shadow-md transition">
          <div className="w-10 h-10 bg-sky-50 text-sky-600 flex items-center justify-center rounded-xl font-bold">🏛️</div>
          <h3 className="font-bold text-lg text-slate-800">Espaços & Patrimônio</h3>
          <p className="text-sm text-slate-600">
            Catálogo completo de teatros, museus e controle de bens históricos tombados no município.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
