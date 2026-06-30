import { Question } from './schema';

export interface ImportPayload {
  category: string;
  subcategory?: string | null;
  quiz_title: string;
  duration_minutes: number;
  questions: Array<{
    question: string;
    options: string[];
    correct_index: number;
    explanation?: string;
  }>;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  payload?: ImportPayload;
}

export function validateImportJson(raw: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { valid: false, error: `JSON غير صالح: ${msg}` };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { valid: false, error: 'يجب أن يكون JSON عبارة عن كائن (object)' };
  }

  const obj = parsed as Record<string, unknown>;

  // category
  if (
    !obj.category ||
    typeof obj.category !== 'string' ||
    obj.category.trim() === ''
  ) {
    return { valid: false, error: 'حقل "category" مطلوب ولا يمكن أن يكون فارغاً' };
  }

  // subcategory (optional)
  if (
    obj.subcategory !== undefined &&
    obj.subcategory !== null &&
    (typeof obj.subcategory !== 'string' || obj.subcategory.trim() === '')
  ) {
    return {
      valid: false,
      error: 'حقل "subcategory" إذا كان موجوداً يجب أن يكون نصاً غير فارغ',
    };
  }

  // quiz_title
  if (
    !obj.quiz_title ||
    typeof obj.quiz_title !== 'string' ||
    obj.quiz_title.trim() === ''
  ) {
    return { valid: false, error: 'حقل "quiz_title" مطلوب ولا يمكن أن يكون فارغاً' };
  }

  // duration_minutes
  if (
    obj.duration_minutes === undefined ||
    obj.duration_minutes === null ||
    typeof obj.duration_minutes !== 'number' ||
    !Number.isInteger(obj.duration_minutes) ||
    obj.duration_minutes <= 0
  ) {
    return {
      valid: false,
      error: '"duration_minutes" يجب أن يكون رقماً صحيحاً موجباً (أكبر من 0)',
    };
  }

  // questions array
  if (!Array.isArray(obj.questions)) {
    return { valid: false, error: '"questions" يجب أن يكون مصفوفة (array)' };
  }
  if (obj.questions.length === 0) {
    return { valid: false, error: '"questions" يجب أن تحتوي على سؤال واحد على الأقل' };
  }

  for (let i = 0; i < obj.questions.length; i++) {
    const q = obj.questions[i] as Record<string, unknown>;
    const num = i + 1;

    if (typeof q !== 'object' || q === null || Array.isArray(q)) {
      return { valid: false, error: `السؤال رقم ${num}: يجب أن يكون كائناً (object)` };
    }

    // question text — support both "question" and "question_text"
    const qText = q.question_text ?? q.question;
    if (!qText || typeof qText !== 'string' || (qText as string).trim() === '') {
      return {
        valid: false,
        error: `السؤال رقم ${num}: حقل "question" مطلوب ولا يمكن أن يكون فارغاً`,
      };
    }

    // options
    if (!Array.isArray(q.options)) {
      return { valid: false, error: `السؤال رقم ${num}: حقل "options" يجب أن يكون مصفوفة` };
    }
    if (q.options.length < 2) {
      return {
        valid: false,
        error: `السؤال رقم ${num}: يجب أن يكون هناك خياران على الأقل في "options"`,
      };
    }
    for (let j = 0; j < q.options.length; j++) {
      if (typeof q.options[j] !== 'string' || (q.options[j] as string).trim() === '') {
        return {
          valid: false,
          error: `السؤال رقم ${num}، الخيار رقم ${j + 1}: لا يمكن أن يكون فارغاً`,
        };
      }
    }

    // correct_index
    if (
      q.correct_index === undefined ||
      q.correct_index === null ||
      typeof q.correct_index !== 'number' ||
      !Number.isInteger(q.correct_index) ||
      q.correct_index < 0 ||
      q.correct_index >= q.options.length
    ) {
      return {
        valid: false,
        error: `السؤال رقم ${num}: "correct_index" يجب أن يكون رقماً صحيحاً بين 0 و ${q.options.length - 1}`,
      };
    }

    // explanation (optional)
    if (
      q.explanation !== undefined &&
      q.explanation !== null &&
      typeof q.explanation !== 'string'
    ) {
      return {
        valid: false,
        error: `السؤال رقم ${num}: "explanation" يجب أن يكون نصاً إذا كان موجوداً`,
      };
    }
  }

  return {
    valid: true,
    payload: {
      category: (obj.category as string).trim(),
      subcategory:
        obj.subcategory && typeof obj.subcategory === 'string'
          ? obj.subcategory.trim()
          : null,
      quiz_title: (obj.quiz_title as string).trim(),
      duration_minutes: obj.duration_minutes as number,
      questions: (obj.questions as Array<Record<string, unknown>>).map((q) => ({
        question: ((q.question_text ?? q.question) as string).trim(),
        options: (q.options as string[]).map((o) => o.trim()),
        correct_index: q.correct_index as number,
        explanation:
          typeof q.explanation === 'string' ? q.explanation.trim() : undefined,
      })),
    },
  };
}

export function toQuestionObjects(payload: ImportPayload): Question[] {
  return payload.questions.map((q) => ({
    question_text: q.question,
    options: q.options,
    correct_index: q.correct_index,
    explanation: q.explanation,
  }));
}
