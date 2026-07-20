/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import AdminPanel from "./components/AdminPanel";
import StudentPanel from "./components/StudentPanel";
import { BookOpen, User, Lock, Heart } from "lucide-react";

export default function App() {
  // Estado para controlar a rota atual ('student' ou 'admin')
  const [route, setRoute] = useState<'student' | 'admin'>('student');

  // Verifica o caminho da URL para carregar a rota correta
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path === "/admin") {
        setRoute('admin');
      } else {
        setRoute('student');
      }
    };

    // Executa na carga inicial
    handleLocationChange();

    // Escuta alterações na navegação do histórico
    window.addEventListener("popstate", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  // Navegação customizada para mudar a URL e atualizar o estado de forma fluida
  const navigateTo = (newRoute: 'student' | 'admin') => {
    const path = newRoute === 'admin' ? '/admin' : '/';
    window.history.pushState({}, "", path);
    setRoute(newRoute);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 flex flex-col font-sans" id="app_root">
      
      {/* BARRA DE NAVEGAÇÃO SUPERIOR */}
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50" id="global_header">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          
          {/* Logo / Título Principal */}
          <div 
            className="flex items-center gap-2.5 cursor-pointer" 
            onClick={() => navigateTo('student')}
            id="logo_container"
          >
            <div className="w-10 h-10 bg-[#0B2545] text-white rounded-xl flex items-center justify-center font-bold shadow-md shadow-[#0B2545]/15">
              ⛪
            </div>
            <div>
              <span className="text-[10px] font-black uppercase text-amber-500 tracking-widest block leading-none">
                EBD Getsêmani
              </span>
              <h1 className="text-lg font-black text-[#0B2545] tracking-tight mt-0.5">
                Desafio Bíblico
              </h1>
            </div>
          </div>

          {/* Seletor de Rota Superior */}
          <div className="flex items-center gap-2" id="header_route_selector">
            <button
              id="header_btn_aluno"
              onClick={() => navigateTo('student')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                route === 'student'
                  ? "bg-[#0B2545] text-white shadow-sm"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-600"
              }`}
            >
              <User className="w-3.5 h-3.5" /> Aluno
            </button>
            <button
              id="header_btn_professor"
              onClick={() => navigateTo('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                route === 'admin'
                  ? "bg-[#0B2545] text-white shadow-sm"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-600"
              }`}
            >
              <Lock className="w-3.5 h-3.5" /> Professor
            </button>
          </div>

        </div>
      </header>

      {/* ÁREA DE CONTEÚDO PRINCIPAL (RENDERIZADO DINAMICAMENTE) */}
      <main className="flex-grow container mx-auto px-4 py-8 max-w-6xl" id="global_main_content">
        {route === 'admin' ? (
          <AdminPanel />
        ) : (
          <StudentPanel />
        )}
      </main>

      {/* RODAPÉ DO APLICATIVO */}
      <footer className="bg-white border-t border-gray-100 py-6 text-center text-xs text-gray-400 mt-auto" id="global_footer">
        <div className="max-w-md mx-auto px-4 space-y-3">
          <p className="font-semibold text-gray-500 flex items-center justify-center gap-1">
            <span>Getsêmani EBD — Desafio Bíblico</span>
          </p>
          <p className="leading-relaxed text-gray-400 font-medium">
            Desenvolvido para edificação espiritual e aprendizado da Escola Bíblica Dominical.
          </p>
          <div className="flex justify-center gap-4 pt-1 text-gray-400">
            {route === 'student' ? (
              <button 
                id="footer_switch_to_admin"
                onClick={() => navigateTo('admin')} 
                className="hover:text-[#0B2545] font-bold underline transition"
              >
                Acesso do Professor (/admin)
              </button>
            ) : (
              <button 
                id="footer_switch_to_student"
                onClick={() => navigateTo('student')} 
                className="hover:text-[#0B2545] font-bold underline transition"
              >
                Voltar para o Desafio (/aluno)
              </button>
            )}
          </div>
        </div>
      </footer>

    </div>
  );
}
