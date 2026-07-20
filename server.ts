/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Carrega as variáveis de ambiente do arquivo .env
dotenv.config();

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(process.cwd(), "data.json");

// Middleware para decodificar JSON
app.use(express.json());

// Interface para as estruturas de dados salvas
interface Question {
  id: string;
  type: 'multiple' | 'boolean';
  title: string;
  options: string[];
  correctAnswer: string;
  justification: string;
}

interface Challenge {
  code: string;
  name: string;
  teacherName: string;
  lessonText: string;
  comments: string;
  status: 'Ativo' | 'Rascunho' | 'Encerrado';
  questions: Question[];
  createdAt: string;
}

interface Submission {
  id: string;
  challengeCode: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  submittedAt: string;
}

interface Database {
  challenges: Challenge[];
  submissions: Submission[];
}

// Perguntas padrão da Lição 1 de Ezequiel para inicializar o banco de dados
const defaultQuestions: Question[] = [
  {
    id: "q_def_1",
    type: "multiple",
    title: "O que o profeta Ezequiel viu no vale que foi restaurado pelo sopro de vida de Deus?",
    options: ["Um exército de ossos secos", "Uma grande muralha de pedras", "Um jardim florido", "Carros de fogo"],
    correctAnswer: "Um exército de ossos secos",
    justification: "Ezequiel 37 relata a visão do vale de ossos secos que se juntaram e ganharam vida através do sopro do Espírito de Deus."
  },
  {
    id: "q_def_2",
    type: "boolean",
    title: "Ezequiel era tanto um profeta quanto um sacerdote da linhagem de Araão.",
    options: ["Verdadeiro", "Falso"],
    correctAnswer: "Verdadeiro",
    justification: "Ezequiel 1:3 indica que ele era filho de Buzi, um sacerdote, exercendo assim o ministério profético e sacerdotal."
  },
  {
    id: "q_def_3",
    type: "multiple",
    title: "Qual foi o símbolo que Deus mandou Ezequiel comer como sinal de que aceitava a palavra divina?",
    options: ["Um rolo de pergaminho", "Um pedaço de pão ázimo", "Um fruto do deserto", "Um mel silvestre"],
    correctAnswer: "Um rolo de pergaminho",
    justification: "Ezequiel 3:1-3 narra que Deus ordenou ao profeta comer o rolo, que em sua boca foi doce como o mel."
  },
  {
    id: "q_def_4",
    type: "boolean",
    title: "Deus chamou Ezequiel de 'Filho do homem' para destacar a sua fragilidade humana diante da soberania divina.",
    options: ["Verdadeiro", "Falso"],
    correctAnswer: "Verdadeiro",
    justification: "A expressão 'filho do homem' é usada mais de 90 vezes no livro para enfatizar a natureza humana do profeta face ao Deus Todo-Poderoso."
  },
  {
    id: "q_def_5",
    type: "boolean",
    title: "Na visão de Ezequiel, a glória do Senhor se retirou do templo antes de sua destruição devido às abominações do povo.",
    options: ["Verdadeiro", "Falso"],
    correctAnswer: "Verdadeiro",
    justification: "Em Ezequiel 10 e 11, vemos a triste retirada da glória de Deus do templo de Jerusalém por conta da idolatria cometida pelo povo."
  },
  {
    id: "q_def_6",
    type: "multiple",
    title: "Quem governava a Babilônia na época em que Ezequiel profetizou no exílio?",
    options: ["Nabucodonosor", "Ciro, o Grande", "Dario, o Medo", "Xerxes"],
    correctAnswer: "Nabucodonosor",
    justification: "Ezequiel foi levado cativo na segunda deportação ordenada pelo rei Nabucodonosor da Babilônia, junto com o rei Joaquim."
  },
  {
    id: "q_def_7",
    type: "boolean",
    title: "Ezequiel viu águas purificadoras que fluíam do templo e curavam as águas salgadas do Mar Morto.",
    options: ["Verdadeiro", "Falso"],
    correctAnswer: "Verdadeiro",
    justification: "Ezequiel 47 detalha a visão das águas que saem de debaixo do templo e trazem vida e saúde onde quer que fluam, inclusive no Mar Morto."
  }
];

const defaultChallenge: Challenge = {
  code: "EZ3Q",
  name: "Lição 1 - Ezequiel e o Templo",
  teacherName: "Prof. Silas",
  lessonText: "Vale de Ossos Secos e o Templo de Ezequiel. O livro de Ezequiel é cheio de visões extraordinárias, revelando a glória de Deus e Seu desejo de restaurar Seu povo israelita mesmo no exílio na Babilônia.",
  comments: "Esta lição ensina sobre esperança, o poder restaurador da Palavra de Deus e a promessa do novo templo.",
  status: "Ativo",
  questions: defaultQuestions,
  createdAt: new Date().toISOString()
};

// Carrega ou inicializa os dados do banco de dados simulado
function loadDatabase(): Database {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      const db = JSON.parse(content);
      if (db && Array.isArray(db.challenges) && Array.isArray(db.submissions)) {
        return db;
      }
    }
  } catch (error) {
    console.error("Erro ao ler banco de dados local. Criando um novo.", error);
  }

  // Se o arquivo não existir ou estiver corrompido, inicializa com os dados padrão
  const initialDb: Database = {
    challenges: [defaultChallenge],
    submissions: []
  };
  saveDatabase(initialDb);
  return initialDb;
}

// Salva os dados no banco de dados simulado
function saveDatabase(db: Database): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (error) {
    console.error("Erro ao salvar dados no banco de dados local.", error);
  }
}

// Algoritmo simples de embaralhamento (Shuffle)
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ==================== ENDPOINTS DA API ====================

// 1. Obter todos os desafios (Painel do Professor)
app.get("/api/challenges", (req, res) => {
  const db = loadDatabase();
  res.json(db.challenges);
});

// 2. Criar ou editar um desafio
app.post("/api/challenges", (req, res) => {
  const { code, name, teacherName, lessonText, comments, status, questions } = req.body;

  if (!name || !teacherName) {
    return res.status(400).json({ error: "Nome do Desafio e Nome do Professor são obrigatórios." });
  }

  const db = loadDatabase();

  // Garante que todas as alternativas de perguntas de múltipla escolha sejam salvas de forma robusta
  const formattedQuestions = (questions || []).map((q: any) => {
    let options = q.options || [];
    let correctAnswer = q.correctAnswer;

    if (q.type === 'boolean') {
      options = ["Verdadeiro", "Falso"];
      if (correctAnswer !== "Verdadeiro" && correctAnswer !== "Falso") {
        correctAnswer = "Verdadeiro"; // Fallback seguro
      }
    } else {
      // Para questões múltiplas, se a resposta não está nas opções, adiciona
      if (!options.includes(correctAnswer)) {
        options[0] = correctAnswer;
      }
    }

    return {
      id: q.id || `q_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      type: q.type,
      title: q.title || "Pergunta Sem Título",
      options,
      correctAnswer,
      justification: q.justification || "Sem justificativa."
    };
  });

  const existingIndex = db.challenges.findIndex((c) => c.code === code);

  if (existingIndex >= 0) {
    // Atualiza desafio existente
    db.challenges[existingIndex] = {
      ...db.challenges[existingIndex],
      name,
      teacherName,
      lessonText,
      comments,
      status: status || db.challenges[existingIndex].status,
      questions: formattedQuestions
    };
    saveDatabase(db);
    res.json(db.challenges[existingIndex]);
  } else {
    // Cria novo desafio
    // Se não tiver código e for liberado, gerará o código no frontend ou backend
    const newChallenge: Challenge = {
      code: code || Math.random().toString(36).substring(2, 6).toUpperCase(),
      name,
      teacherName,
      lessonText: lessonText || "",
      comments: comments || "",
      status: status || 'Rascunho',
      questions: formattedQuestions,
      createdAt: new Date().toISOString()
    };
    db.challenges.push(newChallenge);
    saveDatabase(db);
    res.json(newChallenge);
  }
});

// 3. Excluir um desafio antigo
app.delete("/api/challenges/:code", (req, res) => {
  const { code } = req.params;
  const db = loadDatabase();

  db.challenges = db.challenges.filter((c) => c.code !== code);
  // Remove também os rankings/respostas associados a esse código para liberar espaço
  db.submissions = db.submissions.filter((s) => s.challengeCode !== code);

  saveDatabase(db);
  res.json({ success: true, message: "Desafio excluído com sucesso." });
});

// 4. Buscar informações e questões de um desafio ativo (Aluno)
app.get("/api/challenges/active/:code", (req, res) => {
  const { code } = req.params;
  const db = loadDatabase();

  const challenge = db.challenges.find(
    (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.status === "Ativo"
  );

  if (!challenge) {
    return res.status(404).json({ error: "Nenhum Desafio Disponível. Aguarde o professor liberar o próximo desafio bíblico." });
  }

  res.json(challenge);
});

// 5. Enviar respostas de um Aluno
app.post("/api/submissions", (req, res) => {
  const { challengeCode, studentName, score, totalQuestions } = req.body;

  if (!challengeCode || !studentName) {
    return res.status(400).json({ error: "Código do desafio e nome do aluno são necessários." });
  }

  const db = loadDatabase();

  // Verifica se o aluno já enviou este desafio antes (Trava Anti-Fraude no Backend)
  const alreadySubmitted = db.submissions.some(
    (s) =>
      s.challengeCode.toUpperCase() === challengeCode.toUpperCase() &&
      s.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
  );

  if (alreadySubmitted) {
    return res.status(400).json({ error: "Você já respondeu a este Desafio Bíblico!" });
  }

  const newSubmission: Submission = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    challengeCode: challengeCode.toUpperCase(),
    studentName: studentName.trim(),
    score: Number(score),
    totalQuestions: Number(totalQuestions),
    submittedAt: new Date().toISOString()
  };

  db.submissions.push(newSubmission);
  saveDatabase(db);

  res.json(newSubmission);
});

// 6. Obter o ranking de respostas (leaderboard) para um desafio específico (Professor)
app.get("/api/challenges/:code/submissions", (req, res) => {
  const { code } = req.params;
  const db = loadDatabase();

  const filteredSubmissions = db.submissions
    .filter((s) => s.challengeCode.toUpperCase() === code.trim().toUpperCase())
    .sort((a, b) => b.score - a.score || new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

  res.json(filteredSubmissions);
});

// 7. Gerar perguntas usando IA do Gemini baseando-se no texto de lição e observações do professor
app.post("/api/challenges/generate", async (req, res) => {
  const { name, teacherName, lessonText, comments } = req.body;

  if (!lessonText || lessonText.trim() === "") {
    return res.status(400).json({ error: "Por favor, cole o texto da lição bíblica para que a IA gere as perguntas." });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.status(400).json({
        error: "A chave da API Gemini não está configurada. Configure a variável GEMINI_API_KEY no painel de Secrets antes de prosseguir."
      });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Prompt detalhado em Português para gerar de 7 a 15 perguntas personalizadas da EBD
    const prompt = `Você é um professor teológico especialista em criar desafios e avaliações para a Escola Bíblica Dominical (EBD).
Analise com carinho o seguinte texto de lição bíblica e os comentários do professor para formular perguntas de alta qualidade pedagógica, instrutivas e divertidas.

--- INFORMAÇÕES DA AULA ---
Nome do Desafio/Tema: ${name || 'Lição Bíblica'}
Nome do Professor: ${teacherName || 'Professor da EBD'}
Texto Base da Lição: ${lessonText}
Comentários/Anotações Adicionais: ${comments || 'Nenhum'}

--- REQUISITOS DAS PERGUNTAS ---
1. Gere de 7 a 15 perguntas.
2. Varie os tipos de perguntas entre 'multiple' (Múltipla Escolha com 4 alternativas) e 'boolean' (Verdadeiro ou Falso, onde as opções devem ser obrigatoriamente e exclusivamente ["Verdadeiro", "Falso"]).
3. Para perguntas do tipo 'multiple', forneça exatamente 4 opções. A resposta correta deve estar presente no array.
4. Para perguntas do tipo 'boolean', a resposta correta deve ser obrigatoriamente 'Verdadeiro' ou 'Falso'.
5. Para cada pergunta, escreva uma "justification" (Justificativa Bíblica ou explicação pedagógica) explicando carinhosamente porque aquela resposta é a correta, idealmente citando referências de capítulos e versículos bíblicos.
6. Escreva a resposta estritamente em formato JSON válido, de acordo com o esquema definido. Todo o conteúdo textual deve estar em Português do Brasil.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Você é um mestre de EBD especializado em pedagogia cristã que cria perguntas inspiradoras, fiéis à Bíblia e fáceis de entender para os alunos da escola dominical.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "O enunciado ou pergunta bíblica baseada estritamente no conteúdo fornecido."
              },
              type: {
                type: Type.STRING,
                description: "O tipo da pergunta. Deve ser 'multiple' (múltipla escolha) ou 'boolean' (Verdadeiro ou Falso)."
              },
              correctAnswer: {
                type: Type.STRING,
                description: "A resposta correta exata. Se for tipo 'boolean', deve ser exatamente 'Verdadeiro' ou 'Falso'. Se for 'multiple', deve ser uma das opções presentes em 'options'."
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Se tipo for 'multiple', forneça exatamente 4 opções. Se tipo for 'boolean', forneça exatamente ['Verdadeiro', 'Falso']."
              },
              justification: {
                type: Type.STRING,
                description: "Explicação ou justificativa bíblica pedagógica e amorosa de por que essa resposta está correta."
              }
            },
            required: ["title", "type", "correctAnswer", "options", "justification"]
          }
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Não foi possível obter uma resposta em texto do modelo Gemini.");
    }

    let parsedQuestions = JSON.parse(responseText);

    // Mapeamento e higienização robusta das perguntas geradas
    const sanitizedQuestions = parsedQuestions.map((q: any, idx: number) => {
      let type = q.type === 'boolean' ? 'boolean' : 'multiple';
      let options = q.options;
      let correctAnswer = q.correctAnswer;

      if (type === 'boolean') {
        options = ["Verdadeiro", "Falso"];
        if (correctAnswer !== "Verdadeiro" && correctAnswer !== "Falso") {
          correctAnswer = (correctAnswer === "true" || correctAnswer === true || correctAnswer === "V" || correctAnswer === "Verdadeiro") ? "Verdadeiro" : "Falso";
        }
      } else {
        // Garante que options é um array válido de strings e tem exatamente 4 itens
        if (!Array.isArray(options) || options.length === 0) {
          options = [correctAnswer, "Opção B", "Opção C", "Opção D"];
        } else if (options.length < 4) {
          while (options.length < 4) {
            options.push(`Alternativa ${options.length + 1}`);
          }
        } else if (options.length > 4) {
          options = options.slice(0, 4);
        }

        // Garante que correctAnswer está nas opções
        if (!options.includes(correctAnswer)) {
          options[0] = correctAnswer;
        }

        // REQUISITO CRÍTICO: Embaralhar as alternativas para que a resposta certa não fique na primeira posição (A)
        options = shuffleArray(options);
      }

      return {
        id: `q_ai_${Date.now()}_${idx}`,
        type,
        title: q.title || "Pergunta bíblica gerada",
        options,
        correctAnswer,
        justification: q.justification || "Explicação baseada na lição do dia."
      };
    });

    res.json({ questions: sanitizedQuestions });
  } catch (error: any) {
    console.error("Erro completo ao gerar perguntas via Gemini:", error);
    res.status(500).json({ error: "Ocorreu um erro ao gerar as perguntas por IA: " + error.message });
  }
});

// ==================== CONFIGURAÇÃO DO AMBIENTE VITE ====================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Configura o middleware do Vite para o ambiente de desenvolvimento
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Servir os arquivos estáticos compilados em produção
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Getsêmani EBD] Servidor iniciado na porta ${PORT}`);
  });
}

startServer();
