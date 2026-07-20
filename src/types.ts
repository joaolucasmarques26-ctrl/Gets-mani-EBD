/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Question {
  id: string;
  type: 'multiple' | 'boolean';
  title: string;
  options: string[]; // Por exemplo: ["Opção A", "Opção B", ...] ou ["Verdadeiro", "Falso"]
  correctAnswer: string; // Valor da opção correta
  justification: string; // Explicação bíblica
}

export interface Challenge {
  code: string; // Código de acesso curto (Ex: 5821 ou EZ3Q)
  name: string; // Nome do Desafio (Ex: "Lição 1 - Ezequiel")
  teacherName: string; // Nome do Professor
  lessonText: string; // Texto base da lição
  comments: string; // Comentários adicionais
  status: 'Ativo' | 'Rascunho' | 'Encerrado';
  questions: Question[];
  createdAt: string;
}

export interface Submission {
  id: string;
  challengeCode: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  submittedAt: string;
}
