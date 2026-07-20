/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Sparkles, 
  Plus, 
  Trash2, 
  Check, 
  Lock, 
  Award, 
  Clock, 
  RefreshCw, 
  Edit3, 
  Save, 
  Share2, 
  ArrowRight,
  Database,
  Shuffle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Challenge, Question, Submission } from "../types";

export default function AdminPanel() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  // Lista de desafios carregada do servidor
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loadingChallenges, setLoadingChallenges] = useState(false);

  // Desafio selecionado para visualização do Ranking
  const [selectedChallengeForRank, setSelectedChallengeForRank] = useState<Challenge | null>(null);
  const [rankings, setRankings] = useState<Submission[]>([]);
  const [loadingRankings, setLoadingRankings] = useState(false);

  // Form de criação/edição de desafio
  const [challengeName, setChallengeName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [lessonText, setLessonText] = useState("");
  const [comments, setComments] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editingChallengeCode, setEditingChallengeCode] = useState<string | null>(null);

  // Estados de carregamento e mensagens
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState("");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Carrega os desafios existentes ao carregar o painel
  useEffect(() => {
    if (isLoggedIn) {
      fetchChallenges();
    }
  }, [isLoggedIn]);

  // Polling para atualizar o Ranking em tempo real (a cada 4 segundos) se houver um desafio selecionado
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoggedIn && selectedChallengeForRank) {
      fetchRankings(selectedChallengeForRank.code);
      interval = setInterval(() => {
        fetchRankings(selectedChallengeForRank.code);
      }, 4000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoggedIn, selectedChallengeForRank]);

  // Função para validar login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPassword = passwordInput.trim();
    if (cleanPassword === "Getsêmani123") {
      setIsLoggedIn(true);
      setLoginError("");
    } else {
      setLoginError("Senha incorreta. Tente novamente.");
    }
  };

  // Busca os desafios cadastrados do servidor
  const fetchChallenges = async () => {
    setLoadingChallenges(true);
    try {
      const res = await fetch("/api/challenges");
      if (res.ok) {
        const data = await res.json();
        setChallenges(data);
      }
    } catch (err) {
      console.error("Erro ao buscar desafios:", err);
    } finally {
      setLoadingChallenges(false);
    }
  };

  // Busca os rankings para o código selecionado
  const fetchRankings = async (code: string) => {
    try {
      const res = await fetch(`/api/challenges/${code}/submissions`);
      if (res.ok) {
        const data = await res.json();
        setRankings(data);
      }
    } catch (err) {
      console.error("Erro ao carregar rankings:", err);
    }
  };

  // Função para embaralhar posições de um array
  const shuffleArray = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Aciona a IA do Gemini para gerar as perguntas
  const handleGenerateQuestionsByAI = async () => {
    if (!lessonText.trim()) {
      setAiError("Por favor, cole o texto da lição bíblica no campo acima para que a IA possa lê-lo.");
      return;
    }

    setIsGeneratingAI(true);
    setAiError("");
    setStatusMessage(null);

    try {
      const res = await fetch("/api/challenges/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: challengeName,
          teacherName,
          lessonText,
          comments
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Ocorreu um erro ao gerar perguntas.");
      }

      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setStatusMessage({
          type: "success",
          text: `Sucesso! A IA gerou ${data.questions.length} perguntas baseadas na sua lição bíblica.`
        });
      } else {
        throw new Error("Nenhuma pergunta gerada.");
      }
    } catch (err: any) {
      setAiError(err.message || "Erro de conexão com o servidor de Inteligência Artificial.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Adiciona uma nova pergunta manualmente
  const handleAddQuestionManually = () => {
    const newQuestion: Question = {
      id: `q_man_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      type: "multiple",
      title: "Insira a pergunta aqui...",
      options: ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
      correctAnswer: "Alternativa A",
      justification: "Referência Bíblica ou explicação..."
    };
    setQuestions([...questions, newQuestion]);
  };

  // Altera os valores de uma pergunta no formulário
  const handleUpdateQuestion = (id: string, updatedFields: Partial<Question>) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === id) {
          const updated = { ...q, ...updatedFields };
          // Se mudou o tipo, redefine opções padrão
          if (updatedFields.type) {
            if (updatedFields.type === "boolean") {
              updated.options = ["Verdadeiro", "Falso"];
              updated.correctAnswer = "Verdadeiro";
            } else {
              updated.options = ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"];
              updated.correctAnswer = "Alternativa A";
            }
          }
          return updated;
        }
        return q;
      })
    );
  };

  // Altera um item específico do array de opções de uma pergunta
  const handleUpdateOptionText = (questionId: string, optionIndex: number, text: string) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...q.options];
          const oldOptionValue = newOptions[optionIndex];
          newOptions[optionIndex] = text;

          // Se a opção editada era a resposta correta, atualiza o valor da resposta correta
          let newCorrectAnswer = q.correctAnswer;
          if (q.correctAnswer === oldOptionValue) {
            newCorrectAnswer = text;
          }

          return { ...q, options: newOptions, correctAnswer: newCorrectAnswer };
        }
        return q;
      })
    );
  };

  // Embaralha as alternativas de uma questão para evitar resposta certa fixa
  const handleShuffleQuestionOptions = (questionId: string) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === questionId && q.type === "multiple") {
          const shuffledOptions = shuffleArray(q.options);
          return { ...q, options: shuffledOptions };
        }
        return q;
      })
    );
  };

  // Exclui uma pergunta específica da lista do formulário
  const handleDeleteQuestionFromForm = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  // Salva o desafio no banco de dados (como Rascunho ou Ativo)
  const handleSaveChallenge = async (status: 'Rascunho' | 'Ativo') => {
    if (!challengeName.trim()) {
      setStatusMessage({ type: "error", text: "Preencha o Nome do Desafio antes de salvar." });
      return;
    }
    if (!teacherName.trim()) {
      setStatusMessage({ type: "error", text: "Preencha o Nome do Professor antes de salvar." });
      return;
    }
    if (questions.length === 0) {
      setStatusMessage({ type: "error", text: "Adicione ou gere pelo menos 1 pergunta antes de salvar." });
      return;
    }

    // Valida que cada pergunta de múltipla escolha tem a resposta certa listada
    for (const q of questions) {
      if (q.type === "multiple" && !q.options.includes(q.correctAnswer)) {
        setStatusMessage({
          type: "error",
          text: `A pergunta "${q.title.substring(0, 30)}..." tem uma resposta correta que não corresponde a nenhuma das alternativas.`
        });
        return;
      }
    }

    // Se for ativo e não tiver código, gera um código curto exclusivo
    const code = editingChallengeCode || Math.random().toString(36).substring(2, 6).toUpperCase();

    try {
      const res = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name: challengeName,
          teacherName,
          lessonText,
          comments,
          status,
          questions
        })
      });

      if (res.ok) {
        const saved = await res.json();
        setStatusMessage({
          type: "success",
          text: status === "Ativo" 
            ? `Desafio LIBERADO com sucesso! Código de acesso dos alunos: ${saved.code}`
            : "Rascunho do Desafio salvo com sucesso!"
        });
        
        // Limpa o form após salvar um Ativo para dar feedback, ou apenas atualiza
        if (status === "Ativo") {
          resetForm();
        } else {
          setEditingChallengeCode(saved.code);
        }
        fetchChallenges();
      } else {
        const errData = await res.json();
        throw new Error(errData.error || "Erro ao salvar no servidor.");
      }
    } catch (err: any) {
      setStatusMessage({ type: "error", text: `Falha ao salvar: ${err.message}` });
    }
  };

  // Exclui um desafio permanentemente do banco
  const handleDeleteChallenge = async (code: string) => {
    if (!confirm("Tem certeza que deseja excluir permanentemente este desafio e todos os seus rankings?")) {
      return;
    }

    try {
      const res = await fetch(`/api/challenges/${code}`, { method: "DELETE" });
      if (res.ok) {
        fetchChallenges();
        if (selectedChallengeForRank?.code === code) {
          setSelectedChallengeForRank(null);
          setRankings([]);
        }
        setStatusMessage({ type: "success", text: "Desafio excluído com sucesso!" });
      }
    } catch (err) {
      console.error("Erro ao excluir desafio:", err);
    }
  };

  // Abre um desafio do histórico para edição
  const handleEditChallenge = (challenge: Challenge) => {
    setChallengeName(challenge.name);
    setTeacherName(challenge.teacherName);
    setLessonText(challenge.lessonText || "");
    setComments(challenge.comments || "");
    setQuestions(challenge.questions);
    setEditingChallengeCode(challenge.code);
    setStatusMessage({ type: "success", text: `Editando desafio: ${challenge.name}` });
    window.scrollTo({ top: 300, behavior: "smooth" });
  };

  // Limpa os campos do formulário para criar um novo
  const resetForm = () => {
    setChallengeName("");
    setTeacherName("");
    setLessonText("");
    setComments("");
    setQuestions([]);
    setEditingChallengeCode(null);
    setAiError("");
  };

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4" id="admin_login_container">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-xl p-8"
          id="admin_login_card"
        >
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 bg-[#0B2545]/10 rounded-full flex items-center justify-center text-[#0B2545] mb-3">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B2545] tracking-tight text-center">Getsêmani EBD</h1>
            <p className="text-sm text-gray-500 mt-1">Área Privada do Professor</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Senha de Acesso
              </label>
              <input
                id="admin_password_input"
                type="password"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20 focus:border-[#0B2545] text-gray-800 transition"
                placeholder="Insira a senha do professor"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
              />
            </div>

            {loginError && (
              <p className="text-sm text-red-500 bg-red-50 p-3 rounded-lg border border-red-100 font-medium" id="login_error_msg">
                ⚠️ {loginError}
              </p>
            )}

            <button
              id="admin_login_submit_btn"
              type="submit"
              className="w-full py-3 bg-[#0B2545] hover:bg-[#133054] text-white font-medium rounded-xl transition shadow-lg shadow-[#0B2545]/20 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              Acessar Painel <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-6">
            Dica: A senha padrão contém letras maiúsculas e números.
          </p>
        </motion.div>
      </div>
    );
  }

  // LOGGED-IN ADMIN PANEL
  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-16" id="admin_panel_root">
      
      {/* HEADER DO PROFESSOR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-[#0B2545] text-white p-8 rounded-2xl shadow-xl gap-4">
        <div>
          <span className="bg-[#EEB902] text-[#0B2545] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Getsêmani EBD
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight mt-2">Painel de Controle de Aulas</h1>
          <p className="text-blue-100 text-sm mt-1">Crie lições, gere perguntas com inteligência artificial e acompanhe o ranking dos alunos.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            id="btn_create_new_top"
            onClick={resetForm}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-medium text-sm rounded-xl transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Nova Aula
          </button>
          <button 
            id="btn_logout"
            onClick={() => { setIsLoggedIn(false); setPasswordInput(""); }}
            className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/35 text-red-200 border border-red-500/30 font-medium text-sm rounded-xl transition"
          >
            Sair
          </button>
        </div>
      </div>

      {statusMessage && (
        <motion.div
          id="status_box_alert"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            statusMessage.type === "success" 
              ? "bg-green-50 border-green-200 text-green-800" 
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span className="text-lg">{statusMessage.type === "success" ? "✅" : "❌"}</span>
          <div className="flex-1">
            <p className="font-semibold text-sm">
              {statusMessage.type === "success" ? "Operação Concluída" : "Atenção"}
            </p>
            <p className="text-xs mt-1">{statusMessage.text}</p>
          </div>
          <button 
            onClick={() => setStatusMessage(null)} 
            className="text-xs font-bold opacity-65 hover:opacity-100"
          >
            Fechar
          </button>
        </motion.div>
      )}

      {/* SEÇÃO 1: FORMULÁRIO DE CRIAÇÃO / EDIÇÃO */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-md p-6 md:p-8 space-y-8" id="section_challenge_editor">
        <div>
          <h2 className="text-xl font-bold text-[#0B2545] flex items-center gap-2 border-b border-gray-100 pb-3">
            <Edit3 className="w-5 h-5 text-[#EEB902]" /> 
            {editingChallengeCode ? `Editando Desafio (${editingChallengeCode})` : "Criar Novo Desafio Bíblico"}
          </h2>
          <p className="text-xs text-gray-500 mt-1">Preencha os dados e cole o texto para que a IA formule as perguntas automaticamente.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Nome do Desafio *
            </label>
            <input
              id="input_challenge_name"
              type="text"
              placeholder="Ex: Lição 1 - Ezequiel e o Templo"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/10 focus:border-[#0B2545] text-gray-800 transition"
              value={challengeName}
              onChange={(e) => setChallengeName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Nome do Professor *
            </label>
            <input
              id="input_teacher_name"
              type="text"
              placeholder="Quem está aplicando a aula"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/10 focus:border-[#0B2545] text-gray-800 transition"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Texto Base da Lição Bíblica (Para a IA formular perguntas)
            </label>
            <textarea
              id="textarea_lesson_text"
              rows={6}
              placeholder="Cole aqui a lição bíblica do dia, versículos, tópicos ou resumos para que a inteligência artificial analise."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/10 focus:border-[#0B2545] text-gray-800 transition placeholder-gray-400 font-sans text-sm resize-y"
              value={lessonText}
              onChange={(e) => setLessonText(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Observações e Comentários Adicionais (Opcional)
            </label>
            <textarea
              id="textarea_comments"
              rows={3}
              placeholder="Insira detalhes adicionais que você comentou na aula e deseja que entrem no Desafio."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/10 focus:border-[#0B2545] text-gray-800 transition placeholder-gray-400 font-sans text-sm resize-y"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
            />
          </div>
        </div>

        {/* BOTÃO GERAR POR IA */}
        <div className="pt-2 border-t border-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-xs text-gray-500">
            🪄 A inteligência artificial criará automaticamente de <strong>7 a 15 perguntas</strong> do tipo Múltipla Escolha e Verdadeiro/Falso.
          </div>
          <button
            id="btn_generate_ai"
            type="button"
            disabled={isGeneratingAI}
            onClick={handleGenerateQuestionsByAI}
            className={`px-6 py-3.5 bg-gradient-to-r from-[#0B2545] to-[#EEB902] hover:brightness-110 text-white font-semibold rounded-xl shadow-md transition flex items-center justify-center gap-2 shrink-0 ${
              isGeneratingAI ? "opacity-75 cursor-not-allowed" : "active:scale-[0.98]"
            }`}
          >
            {isGeneratingAI ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" /> Analisando Lição Bíblica...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-[#EEB902]" /> Gerar Perguntas por IA
              </>
            )}
          </button>
        </div>

        {aiError && (
          <p className="text-sm text-red-500 bg-red-50 p-3 rounded-lg border border-red-100 font-medium" id="ai_error_msg">
            ⚠️ {aiError}
          </p>
        )}

        {/* CONTEÚDO DAS PERGUNTAS GERADAS/EDITÁVEIS */}
        {questions.length > 0 && (
          <div className="space-y-6 pt-6 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0B2545] flex items-center gap-2">
                Perguntas do Desafio ({questions.length})
              </h3>
              <button
                id="btn_add_manual_question"
                type="button"
                onClick={handleAddQuestionManually}
                className="px-3 py-1.5 bg-[#0B2545]/5 hover:bg-[#0B2545]/10 text-[#0B2545] text-xs font-semibold rounded-lg transition flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Pergunta Manual
              </button>
            </div>

            {/* LISTA DE PERGUNTAS */}
            <div className="space-y-6" id="questions_editor_list">
              {questions.map((q, qIndex) => (
                <div 
                  key={q.id} 
                  className="p-5 bg-gray-50 rounded-xl border border-gray-100 space-y-4 relative group"
                  id={`question_card_${qIndex}`}
                >
                  <button
                    id={`btn_delete_q_${qIndex}`}
                    type="button"
                    title="Excluir Pergunta"
                    onClick={() => handleDeleteQuestionFromForm(q.id)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-7 h-7 bg-[#0B2545] text-white rounded-full flex items-center justify-center font-bold text-xs shrink-0">
                      {qIndex + 1}
                    </span>
                    
                    <div className="flex items-center gap-2">
                      <select
                        id={`select_type_q_${qIndex}`}
                        value={q.type}
                        onChange={(e) => handleUpdateQuestion(q.id, { type: e.target.value as 'multiple' | 'boolean' })}
                        className="bg-white border border-gray-200 px-3 py-1 rounded-md text-xs font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#0B2545]"
                      >
                        <option value="multiple">Múltipla Escolha</option>
                        <option value="boolean">Verdadeiro ou Falso (V/F)</option>
                      </select>
                    </div>

                    {q.type === "multiple" && (
                      <button
                        id={`btn_shuffle_options_q_${qIndex}`}
                        type="button"
                        onClick={() => handleShuffleQuestionOptions(q.id)}
                        className="text-xs text-gray-500 hover:text-[#0B2545] flex items-center gap-1 bg-white px-2 py-1 rounded border border-gray-200 transition"
                        title="Embaralhar as alternativas de forma aleatória"
                      >
                        <Shuffle className="w-3 h-3" /> Embaralhar Opções
                      </button>
                    )}
                  </div>

                  {/* Enunciado */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                      Enunciado / Pergunta
                    </label>
                    <input
                      id={`input_title_q_${qIndex}`}
                      type="text"
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#0B2545]"
                      value={q.title}
                      onChange={(e) => handleUpdateQuestion(q.id, { title: e.target.value })}
                    />
                  </div>

                  {/* Alternativas de Respostas */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Alternativas e Resposta Correta (Selecione a correta)
                    </label>

                    {q.type === "boolean" ? (
                      /* INTERFACE DE VERDADEIRO OU FALSO (Botões exclusivos de seleção) */
                      <div className="flex gap-4 items-center bg-white p-3 rounded-xl border border-gray-100" id={`vf_interface_q_${qIndex}`}>
                        <span className="text-xs text-gray-500 font-medium mr-2">Resposta Correta:</span>
                        <div className="flex gap-2">
                          <button
                            id={`btn_vf_v_q_${qIndex}`}
                            type="button"
                            onClick={() => handleUpdateQuestion(q.id, { correctAnswer: "Verdadeiro" })}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                              q.correctAnswer === "Verdadeiro"
                                ? "bg-green-600 text-white shadow-md ring-2 ring-green-600/30"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                          >
                            Verdadeiro
                          </button>
                          <button
                            id={`btn_vf_f_q_${qIndex}`}
                            type="button"
                            onClick={() => handleUpdateQuestion(q.id, { correctAnswer: "Falso" })}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                              q.correctAnswer === "Falso"
                                ? "bg-red-600 text-white shadow-md ring-2 ring-red-600/30"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                          >
                            Falso
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* INTERFACE DE MÚLTIPLA ESCOLHA */
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id={`multiple_interface_q_${qIndex}`}>
                        {q.options.map((option, optIdx) => (
                          <div 
                            key={optIdx} 
                            className={`flex items-center gap-2 bg-white px-3 py-2 rounded-xl border transition ${
                              q.correctAnswer === option 
                                ? "border-green-400 bg-green-50/20" 
                                : "border-gray-200"
                            }`}
                          >
                            <input
                              id={`radio_correct_q_${qIndex}_opt_${optIdx}`}
                              type="radio"
                              name={`correct_${q.id}`}
                              checked={q.correctAnswer === option}
                              onChange={() => handleUpdateQuestion(q.id, { correctAnswer: option })}
                              className="text-green-600 focus:ring-green-500"
                            />
                            <span className="text-xs font-bold text-gray-400 mr-1">
                              {String.fromCharCode(65 + optIdx)})
                            </span>
                            <input
                              id={`input_opt_q_${qIndex}_opt_${optIdx}`}
                              type="text"
                              className="flex-1 bg-transparent text-sm text-gray-700 focus:outline-none"
                              value={option}
                              onChange={(e) => handleUpdateOptionText(q.id, optIdx, e.target.value)}
                            />
                            {q.correctAnswer === option && (
                              <span className="text-[10px] font-bold uppercase bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                                Correta
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Justificativa Bíblica */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                      Justificativa Bíblica ou Comentário de Aprendizado (Exibido após o aluno responder)
                    </label>
                    <textarea
                      id={`textarea_justification_q_${qIndex}`}
                      rows={2}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#0B2545]"
                      placeholder="Explique o fundamento bíblico desta resposta..."
                      value={q.justification}
                      onChange={(e) => handleUpdateQuestion(q.id, { justification: e.target.value })}
                    />
                  </div>

                </div>
              ))}
            </div>

            {/* BOTÕES DE SALVAMENTO/LIBERAÇÃO */}
            <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex gap-3">
                <button
                  id="btn_save_draft"
                  type="button"
                  onClick={() => handleSaveChallenge("Rascunho")}
                  className="px-5 py-3 border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium rounded-xl transition flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4 text-gray-400" /> Salvar Rascunho
                </button>
                <button
                  id="btn_add_manual_question_footer"
                  type="button"
                  onClick={handleAddQuestionManually}
                  className="px-5 py-3 border border-[#0B2545]/15 text-[#0B2545] hover:bg-[#0B2545]/5 font-medium rounded-xl transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Pergunta Manual
                </button>
              </div>

              {/* BOTÃO GRANDE DE LIBERAR DESAFIO */}
              <button
                id="btn_release_challenge"
                type="button"
                onClick={() => handleSaveChallenge("Ativo")}
                className="px-8 py-4 bg-[#EEB902] hover:bg-[#d6a602] text-[#0B2545] font-bold text-base rounded-xl shadow-lg shadow-yellow-500/20 transition active:scale-[0.98] flex items-center justify-center gap-2.5"
              >
                <Share2 className="w-5 h-5" /> Liberar Desafio para os Alunos
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SEÇÃO 2: HISTÓRICO DE DESAFIOS CRIADOS */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-md p-6 md:p-8 space-y-6" id="section_created_challenges">
        <div>
          <h2 className="text-xl font-bold text-[#0B2545] flex items-center gap-2 border-b border-gray-100 pb-3">
            <BookOpen className="w-5 h-5 text-[#EEB902]" /> Histórico de Desafios Criados
          </h2>
          <p className="text-xs text-gray-500 mt-1">Gerencie as lições da EBD e acesse os rankings em tempo real de cada código.</p>
        </div>

        {loadingChallenges ? (
          <div className="flex items-center justify-center py-8 text-gray-400 gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" /> Carregando histórico...
          </div>
        ) : challenges.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">
            Nenhuma lição ou desafio cadastrado ainda. Comece criando um acima!
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse" id="challenges_history_table">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold uppercase text-gray-500 tracking-wider">
                  <th className="py-4 px-5">Desafio / Tema</th>
                  <th className="py-4 px-5">Professor</th>
                  <th className="py-4 px-5">Código de Acesso</th>
                  <th className="py-4 px-5">Perguntas</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm text-gray-700">
                {challenges.map((c) => (
                  <tr 
                    key={c.code} 
                    className={`hover:bg-gray-50/50 transition cursor-pointer ${
                      selectedChallengeForRank?.code === c.code ? "bg-blue-50/20" : ""
                    }`}
                    onClick={() => {
                      setSelectedChallengeForRank(c);
                      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
                    }}
                  >
                    <td className="py-4 px-5 font-semibold text-[#0B2545]">{c.name}</td>
                    <td className="py-4 px-5 text-gray-500">{c.teacherName}</td>
                    <td className="py-4 px-5 font-mono font-bold text-blue-600 bg-blue-50/50 px-2.5 py-1 rounded inline-block mt-2">
                      {c.code}
                    </td>
                    <td className="py-4 px-5 text-gray-500">{c.questions?.length || 0} questões</td>
                    <td className="py-4 px-5">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                        c.status === "Ativo" 
                          ? "bg-green-100 text-green-700" 
                          : "bg-amber-100 text-amber-700"
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        id={`btn_edit_challenge_row_${c.code}`}
                        title="Editar Desafio"
                        onClick={() => handleEditChallenge(c)}
                        className="p-1 text-gray-400 hover:text-blue-600 transition"
                      >
                        <Edit3 className="w-4 h-4 inline" />
                      </button>
                      <button
                        id={`btn_delete_challenge_row_${c.code}`}
                        title="Excluir Desafio"
                        onClick={() => handleDeleteChallenge(c.code)}
                        className="p-1 text-gray-400 hover:text-red-500 transition"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SEÇÃO 3: RANKINGS INDIVIDUAIS POR DESAFIO SELECIONADO */}
      <AnimatePresence>
        {selectedChallengeForRank && (
          <motion.div
            id="section_live_rankings"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white border border-gray-100 rounded-2xl shadow-lg p-6 md:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-4 gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded">
                  Ranking em Tempo Real • Código {selectedChallengeForRank.code}
                </span>
                <h2 className="text-xl font-bold text-[#0B2545] mt-2">
                  Resultados: {selectedChallengeForRank.name}
                </h2>
                <p className="text-xs text-gray-500 mt-1">Professor: {selectedChallengeForRank.teacherName}</p>
              </div>

              {/* Indicador de Polling Ativo */}
              <div className="flex items-center gap-2 text-xs text-green-600 font-medium bg-green-50 px-3 py-1.5 rounded-full self-start">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Atualizando em tempo real...
              </div>
            </div>

            {rankings.length === 0 ? (
              <div className="text-center py-12 text-gray-400 text-sm">
                Nenhum Aluno da EBD respondeu a esta lição ainda. Compartilhe o código <strong>{selectedChallengeForRank.code}</strong> para começarem a jogar!
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Top 3 Alunos */}
                  {rankings.slice(0, 3).map((sub, index) => (
                    <div 
                      key={sub.id} 
                      className={`p-4 rounded-xl border flex items-center justify-between shadow-sm relative overflow-hidden ${
                        index === 0 
                          ? "bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200" 
                          : index === 1 
                          ? "bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200"
                          : "bg-gradient-to-r from-amber-50/20 to-orange-50/20 border-orange-100"
                      }`}
                      id={`top_rank_box_${index}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-black text-gray-400/50">
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                        </span>
                        <div>
                          <p className="font-bold text-[#0B2545] text-sm truncate max-w-[150px]">{sub.studentName}</p>
                          <p className="text-[10px] text-gray-400">
                            Em {new Date(sub.submittedAt).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-[#0B2545]">{sub.score}</span>
                        <span className="text-xs text-gray-500">/{sub.totalQuestions} acertos</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tabela completa de posições */}
                <div className="overflow-hidden border border-gray-50 rounded-xl">
                  <table className="w-full text-left border-collapse" id="ranking_table">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold uppercase text-gray-500">
                        <th className="py-3 px-4 w-16 text-center">Posição</th>
                        <th className="py-3 px-4">Nome do Aluno da EBD</th>
                        <th className="py-3 px-4 text-center">Acertos / Total</th>
                        <th className="py-3 px-4 text-center">Porcentagem</th>
                        <th className="py-3 px-4 text-right">Data de Envio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-sm">
                      {rankings.map((sub, index) => {
                        const percent = Math.round((sub.score / sub.totalQuestions) * 100);
                        return (
                          <tr key={sub.id} className="hover:bg-gray-50/40 transition">
                            <td className="py-3.5 px-4 text-center font-bold text-[#0B2545]">
                              {index + 1}º
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-gray-800">{sub.studentName}</td>
                            <td className="py-3.5 px-4 text-center font-mono font-semibold">
                              {sub.score} / {sub.totalQuestions}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                percent >= 80 
                                  ? "bg-green-100 text-green-700" 
                                  : percent >= 50 
                                  ? "bg-blue-100 text-blue-700" 
                                  : "bg-gray-100 text-gray-600"
                              }`}>
                                {percent}%
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right text-xs text-gray-400">
                              {new Date(sub.submittedAt).toLocaleDateString("pt-BR")} às {new Date(sub.submittedAt).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
