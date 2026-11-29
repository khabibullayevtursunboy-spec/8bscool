import { StorageService } from './storage';
import { TestQuestion } from '../types';

// Savol banki: CSV import/eksport, dublikat tekshiruvi, statistika.

export function normalize(s: string): string { return s.trim().toLowerCase().replace(/\s+/g, ' '); }

export function findDuplicates(questions: TestQuestion[]): TestQuestion[] {
  const seen = new Map<string, TestQuestion>();
  const dups: TestQuestion[] = [];
  for (const q of questions) {
    const key = normalize(q.question);
    if (seen.has(key)) dups.push(q); else seen.set(key, q);
  }
  return dups;
}

export function exportQuestionsCsv(questions: TestQuestion[]): string {
  const header = ['id', 'subject', 'question', 'A', 'B', 'C', 'D', 'correct', 'explanation', 'points', 'difficulty', 'tags'];
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = questions.map(q => {
    const opts = [...q.options]; while (opts.length < 4) opts.push('');
    return [
      q.id, q.subject, q.question, opts[0], opts[1], opts[2], opts[3],
      String(q.correctIndex + 1), q.explanation, String(q.points), q.difficulty || '', (q.tags || []).join(';'),
    ].map(esc).join(',');
  });
  return [header.map(esc).join(','), ...rows].join('\n');
}

export function importQuestionsCsv(csv: string): { added: number; skipped: number } {
  const lines = csv.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { added: 0, skipped: 0 };
  const existing = new Set(StorageService.getQuestions().map(q => normalize(q.question)));
  let added = 0, skipped = 0;
  const start = lines[0].toLowerCase().includes('question') ? 1 : 0;
  for (let i = start; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 5) { skipped++; continue; }
    const [, subject, question, a, b, c, d, correct, explanation, points] = cols;
    if (!question?.trim()) { skipped++; continue; }
    if (existing.has(normalize(question))) { skipped++; continue; }
    const options = [a, b, c, d].filter(x => x && x.trim());
    const correctIndex = Math.max(0, Math.min(options.length - 1, (parseInt(correct || '1', 10) || 1) - 1));
    StorageService.addQuestion({
      subject: subject?.trim() || 'Texnologiya',
      question: question.trim(),
      options: options.length >= 2 ? options : ['A', 'B'],
      correctIndex,
      explanation: (explanation || '').trim(),
      points: parseInt(points || '20', 10) || 20,
    });
    existing.add(normalize(question));
    added++;
  }
  return { added, skipped };
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []; let cur = ''; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export function questionStats(q: TestQuestion): { answered: number; correct: number; accuracy: number } {
  const answered = q.answeredCount ?? 0; const correct = q.correctCount ?? 0;
  return { answered, correct, accuracy: answered ? Math.round((correct / answered) * 100) : 0 };
}
