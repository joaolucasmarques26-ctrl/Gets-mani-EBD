/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  User, 
  Key, 
  Check, 
  X, 
  Award, 
  ArrowRight, 
  RotateCcw,
  Sparkles,
  Bookmark,
  ChevronRight,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Challenge, Question } from "../types";

export default function StudentPanel() {
  // Estados de navegação e fluxo
  const [step, setStep] = useState<'access' | 'quiz' | 'completed'>('access');
  
  // Estados do formulário de acesso
  const [studentName, setStudentName] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [accessError, setAccessError] = useState("");
  const [loadingChallenge, setLoadingChallenge] = useState(false);

  // Desafio carregado do servidor
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);

  // Estados do quiz ativo
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hasAnsweredCurrent, setHasAnsweredCurrent] = useState(false);
  const [score, setScore] = useState(0);

  // Histórico de desafios concluídos guardados no localStorage para a trava anti-fraude
  const [completedChallenges, setCompletedChallenges] = useState<Record<string, { score: number; total: number }>>({});

  // Carrega histórico de finalizações no início para aplicar a trava anti-fraude
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ebd_completed_challenges_v1");
      if (stored) {
        setCompletedChallenges(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Erro ao ler localStorage:", e);
    }
  }, []);

  // Trata o envio de login de acesso ao desafio
  const handleAccessChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccessError("");

    const cleanCode = accessCode.trim().toUpperCase();
    const cleanName = studentName.trim();

    if (!cleanName) {
      setAccessError("Por favor, digite o seu nome completo.");
      return;
    }

    if (!cleanCode) {
      setAccessError("Por favor, informe o código do desafio bíblico.");
      return;
    }

    // 1. TRAVA ANTI-FRAUDE (localStorage)
    if (completedChallenges[cleanCode]) {
      const pastResult = completedChallenges[cleanCode];
      setAccessError(
        `Você já participou deste Desafio Bíblico (${cleanCode}) anteriormente e acertou ${pastResult.score} de ${pastResult.total} perguntas! Por motivos de ética, só é permitido responder uma vez.`
      );
      return;
    }

    setLoadingChallenge(true);

    try {
      // 2. Busca desafio no servidor central
      const res = await fetch(`/api/challenges/active/${cleanCode}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Código do desafio inválido ou desafio inativo.");
      }

      // Desafio encontrado e ativo!
      setActiveChallenge(data);
      setQuestions(data.questions || []);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setHasAnsweredCurrent(false);
      setScore(0);
      setStep('quiz');
    } catch (err: any) {
      setAccessError(err.message || "Nenhum Desafio Disponível. Aguarde o professor liberar o próximo desafio bíblico.");
    } finally {
      setLoadingChallenge(false);
    }
  };

  // Trata a seleção de uma resposta pelo aluno
  const handleSelectAnswer = (option: string) => {
    if (hasAnsweredCurrent) return; // Impede alterar a resposta após o feedback instantâneo

    setSelectedAnswer(option);
    setHasAnsweredCurrent(true);

    const currentQuestion = questions[currentQuestionIndex];
    if (option === currentQuestion.correctAnswer) {
      setScore((prev) => prev + 1);
    }
  };

  // Avança para a próxima pergunta ou envia as respostas finais
  const handleNextQuestion = async () => {
    const isLast = currentQuestionIndex === questions.length - 1;

    if (isLast) {
      // Envia o resultado para o banco centralizado
      if (activeChallenge) {
        try {
          await fetch("/api/submissions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              challengeCode: activeChallenge.code,
              studentName: studentName.trim(),
              score: score,
              totalQuestions: questions.length
            })
          });

          // Atualiza localStorage para travar novos acessos a este código
          const updatedHistory = {
            ...completedChallenges,
            [activeChallenge.code]: { score, total: questions.length }
          };
          setCompletedChallenges(updatedHistory);
          localStorage.setItem("ebd_completed_challenges_v1", JSON.stringify(updatedHistory));

        } catch (err) {
          console.error("Erro ao registrar pontuação:", err);
        }
      }
      setStep('completed');
    } else {
      // Avança para a próxima questão
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setHasAnsweredCurrent(false);
    }
  };

  // Retorna à tela inicial de acesso
  const handleReset = () => {
    setAccessCode("");
    setActiveChallenge(null);
    setQuestions([]);
    setStep('access');
    setAccessError("");
  };

  // Retorna um emoji e uma mensagem amigável de desempenho ao finalizar
  const getFeedbackMessage = () => {
    const total = questions.length;
    if (total === 0) return { title: "Concluído!", subtitle: "Parabéns por participar." };
    const ratio = score / total;

    if (ratio === 1) {
      return {
        title: "Excelente! Parabéns! 👑",
        subtitle: "Você demonstrou total dedicação e atenção aos ensinamentos bíblicos. Deus abençoe seus estudos!"
      };
    } else if (ratio >= 0.7) {
      return {
        title: "Muito bem! 🌟",
        subtitle: "Seu conhecimento está afiado e você teve um ótimo desempenho no Desafio Bíblico!"
      };
    } else {
      return {
        title: "Bom esforço! 📖",
        subtitle: "A leitura bíblica diária enriquece a alma. Que tal reler os textos bíblicos e tentar novamente no próximo desafio?"
      };
    }
  };

  // ==================== RENDERS ====================

  // 1. TELA DE ACESSO AO DESAFIO
  if (step === 'access') {
    return (
      <div className="max-w-md mx-auto px-4 py-8" id="student_access_root">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden"
          id="student_access_card"
        >
          {/* Top Banner de Boas-Vindas */}
          <div className="bg-[#0B2545] text-white p-8 text-center space-y-3 relative">
            <div className="absolute top-3 right-3 bg-[#EEB902] text-[#0B2545] font-black text-[10px] px-2 py-0.5 rounded-full tracking-wider uppercase">
              Aluno EBD
            </div>
            <div className="w-16 h-16 bg-[#EEB902]/20 text-[#EEB902] rounded-full flex items-center justify-center mx-auto shadow-inner">
              <BookOpen className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Getsêmani EBD</h1>
              <p className="text-xs text-blue-100 mt-1">Fortalecendo a fé através da Palavra de Deus</p>
            </div>
          </div>

          {/* Form de Cadastro */}
          <form onSubmit={handleAccessChallenge} className="p-6 space-y-6">
            <div className="text-center">
              <h2 className="text-lg font-bold text-[#0B2545]">Entrar no Desafio Bíblico</h2>
              <p className="text-xs text-gray-400 mt-1">Preencha seu nome e digite o código informado pelo professor.</p>
            </div>

            <div className="space-y-4">
              {/* Campo Nome Completo */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#0B2545]" /> Nome Completo do Aluno
                </label>
                <input
                  id="student_name_input"
                  type="text"
                  placeholder="Seu nome para o Ranking da sala"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/15 focus:border-[#0B2545] text-gray-800 transition text-sm"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                />
              </div>

              {/* Campo Código de Acesso */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-[#0B2545]" /> Código do Desafio
                </label>
                <input
                  id="challenge_code_input"
                  type="text"
                  placeholder="Código de 4 caracteres (Ex: EZ3Q)"
                  maxLength={10}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B2545]/15 focus:border-[#0B2545] text-gray-800 transition text-sm font-mono font-bold uppercase tracking-widest placeholder:normal-case placeholder:font-sans placeholder:tracking-normal"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                />
              </div>
            </div>

            {/* Aviso de erro estilizado */}
            {accessError && (
              <motion.div 
                id="access_error_alert"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{accessError}</span>
              </motion.div>
            )}

            {/* Botão de Entrar */}
            <button
              id="student_join_btn"
              type="submit"
              disabled={loadingChallenge}
              className={`w-full py-3.5 bg-[#0B2545] hover:bg-[#123156] text-white font-bold rounded-xl shadow-lg shadow-[#0B2545]/20 transition flex items-center justify-center gap-2 ${
                loadingChallenge ? "opacity-75 cursor-not-allowed" : "active:scale-[0.98]"
              }`}
            >
              {loadingChallenge ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" /> Verificando código...
                </>
              ) : (
                <>
                  Entrar no Desafio <ArrowRight className="w-4 h-4 text-[#EEB902]" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // 2. INTERFACE ATIVA DO DESAFIO (QUIZ EM ANDAMENTO)
  if (step === 'quiz' && activeChallenge) {
    const currentQuestion = questions[currentQuestionIndex];
    const progressPercent = Math.round(((currentQuestionIndex) / questions.length) * 100);

    return (
      <div className="max-w-xl mx-auto px-4 py-6 space-y-6" id="student_quiz_root">
        
        {/* Cabecalho da Aula Ativa */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex items-center justify-between" id="student_quiz_header">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Desafio Bíblico Ativo
            </span>
            <h2 className="text-sm font-bold text-[#0B2545] line-clamp-1">{activeChallenge.name}</h2>
            <p className="text-[10px] text-gray-500">Por: {activeChallenge.teacherName}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-bold text-gray-400">Pontuação:</span>
            <p className="text-sm font-black text-green-600">{score} acertos</p>
          </div>
        </div>

        {/* Card Principal da Pergunta */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden" id="student_question_card">
          
          {/* Barra de Progresso */}
          <div className="w-full bg-gray-100 h-1.5" id="progress_bar_container">
            <div 
              className="bg-[#EEB902] h-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
              id="progress_bar_fill"
            />
          </div>

          <div className="p-6 space-y-6">
            {/* Indicador Numérico */}
            <div className="flex items-center justify-between text-xs text-gray-400 font-bold uppercase tracking-wider">
              <span>Pergunta {currentQuestionIndex + 1} de {questions.length}</span>
              <span className="bg-[#0B2545]/5 text-[#0B2545] px-2.5 py-1 rounded-md text-[10px]">
                {currentQuestion.type === 'multiple' ? 'Múltipla Escolha' : 'Verdadeiro ou Falso'}
              </span>
            </div>

            {/* Enunciado da Questão */}
            <h3 className="text-lg font-bold text-[#0B2545] leading-snug">
              {currentQuestion.title}
            </h3>

            {/* OPÇÕES DE RESPOSTAS (Botões grandes e fáceis de tocar) */}
            <div className="space-y-3" id="quiz_options_container">
              {currentQuestion.options.map((option, index) => {
                const isSelected = selectedAnswer === option;
                const isCorrect = option === currentQuestion.correctAnswer;
                
                // Classes de estilo condicional baseadas no estado da resposta
                let optionStyle = "border-gray-200 hover:border-gray-300 bg-gray-50 text-gray-700";
                
                if (hasAnsweredCurrent) {
                  if (isCorrect) {
                    // Resposta certa fica sempre verde após responder
                    optionStyle = "border-green-500 bg-green-50 text-green-900 font-bold shadow-md ring-2 ring-green-500/20";
                  } else if (isSelected) {
                    // Se o usuário selecionou uma incorreta, fica vermelha
                    optionStyle = "border-red-500 bg-red-50 text-red-950 font-bold shadow-md ring-2 ring-red-500/20";
                  } else {
                    // Outras opções incorretas não marcadas ficam apagadas
                    optionStyle = "border-gray-100 bg-gray-50/50 text-gray-400 opacity-60";
                  }
                } else {
                  // Se ainda não respondeu e passou o cursor/marcou
                  if (isSelected) {
                    optionStyle = "border-[#0B2545] bg-[#0B2545]/5 text-[#0B2545] font-bold";
                  }
                }

                return (
                  <button
                    id={`btn_option_idx_${index}`}
                    key={index}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() => handleSelectAnswer(option)}
                    className={`w-full p-4 rounded-xl border text-left text-sm flex items-center justify-between transition active:scale-[0.99] gap-3 ${optionStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      {currentQuestion.type === "multiple" && (
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                          hasAnsweredCurrent && isCorrect 
                            ? "bg-green-600 text-white" 
                            : isSelected 
                            ? "bg-[#0B2545] text-white" 
                            : "bg-white border border-gray-200 text-gray-500"
                        }`}>
                          {String.fromCharCode(65 + index)}
                        </span>
                      )}
                      <span className="leading-tight">{option}</span>
                    </div>

                    {/* Ícones de acerto e erro no feedback instantâneo */}
                    {hasAnsweredCurrent && (
                      <div className="shrink-0">
                        {isCorrect ? (
                          <div className="w-5 h-5 bg-green-600 rounded-full flex items-center justify-center text-white">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : isSelected ? (
                          <div className="w-5 h-5 bg-red-600 rounded-full flex items-center justify-center text-white">
                            <X className="w-3.5 h-3.5" />
                          </div>
                        ) : null}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* FEEDBACK BÍBLICO INSTANTÂNEO (Revelado imediatamente após marcar) */}
            <AnimatePresence>
              {hasAnsweredCurrent && (
                <motion.div
                  id="instant_feedback_block"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className={`p-4 rounded-xl border mt-2 space-y-2 ${
                    selectedAnswer === currentQuestion.correctAnswer 
                      ? "bg-green-50 border-green-200 text-green-900" 
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}>
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Bookmark className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {selectedAnswer === currentQuestion.correctAnswer 
                          ? "Parabéns! Resposta Correta!" 
                          : `Não desanime! A resposta certa era: ${currentQuestion.correctAnswer}`}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed opacity-90 font-medium">
                      💡 <strong>Justificativa Bíblica:</strong> {currentQuestion.justification}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Rodapé de Ação */}
          {hasAnsweredCurrent && (
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-end" id="next_question_footer">
              <button
                id="btn_next_question"
                type="button"
                onClick={handleNextQuestion}
                className="px-6 py-2.5 bg-[#0B2545] hover:bg-[#123156] text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 transition text-sm active:scale-[0.98]"
              >
                {currentQuestionIndex === questions.length - 1 ? "Ver Resultado" : "Próxima Pergunta"}
                <ChevronRight className="w-4 h-4 text-[#EEB902]" />
              </button>
            </div>
          )}

        </div>
      </div>
    );
  }

  // 3. TELA DE FINALIZAÇÃO E PONTUAÇÃO FINAL
  if (step === 'completed') {
    const feedback = getFeedbackMessage();
    const successRatio = Math.round((score / questions.length) * 100) || 0;

    return (
      <div className="max-w-md mx-auto px-4 py-8" id="student_completed_root">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden p-6 md:p-8 text-center space-y-6"
          id="student_completed_card"
        >
          {/* Medalha / Troféu de Conclusão */}
          <div className="relative">
            <div className="w-24 h-24 bg-[#EEB902]/10 text-[#EEB902] rounded-full flex items-center justify-center mx-auto ring-8 ring-yellow-500/5 animate-pulse">
              <Award className="w-12 h-12" />
            </div>
            <div className="absolute top-0 right-1/3 animate-bounce">
              <Sparkles className="w-5 h-5 text-yellow-500" />
            </div>
          </div>

          {/* Nome e Desempenho */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Desafio Concluído!
            </span>
            <h1 className="text-2xl font-black text-[#0B2545] tracking-tight">{feedback.title}</h1>
            <p className="text-xs text-gray-500 font-medium px-4 leading-relaxed">{feedback.subtitle}</p>
          </div>

          {/* Placar de Pontuação */}
          <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 grid grid-cols-2 gap-4 divide-x divide-gray-200">
            <div className="text-center">
              <span className="text-xs text-gray-400 font-bold">Acertos</span>
              <p className="text-3xl font-black text-[#0B2545] mt-1">{score} <span className="text-sm font-medium text-gray-400">/ {questions.length}</span></p>
            </div>
            <div className="text-center">
              <span className="text-xs text-gray-400 font-bold font-sans">Aproveitamento</span>
              <p className="text-3xl font-black text-[#0B2545] mt-1">{successRatio}%</p>
            </div>
          </div>

          <p className="text-[10px] text-gray-400 leading-normal bg-blue-50/50 p-3 rounded-lg border border-blue-100/50">
            🛡️ Sua pontuação foi enviada para o ranking do professor. A trava anti-fraude está ativa para este código.
          </p>

          {/* Botão de Fechar / Voltar */}
          <button
            id="btn_back_home"
            type="button"
            onClick={handleReset}
            className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-sm"
          >
            <RotateCcw className="w-4 h-4 text-gray-500" /> Responder outro código
          </button>
        </motion.div>
      </div>
    );
  }

  return null;
}
