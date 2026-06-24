import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Helper to get Gemini Client lazily
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is missing.");
      return null;
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// 1. AI Assistant for Resume
app.post('/api/ai/assistant/resume', async (req, res) => {
  try {
    const { profile, prompt } = req.body;
    const ai = getGeminiClient();
    
    if (!ai) {
      // Graceful mock fallback if API key is not configured
      return res.json({
        success: true,
        isMock: true,
        text: `[FALLBACK] Ваш ИИ-ассистент: Кажется, API-ключ Gemini не настроен, но вот рекомендации на основе ваших данных:\n\n` +
              `Для должности "${profile.desiredPosition || 'Специалист'}" мы рекомендуем:\n` +
              `1. В разделе "О себе" подчеркнуть ваши навыки: ${profile.skills?.join(', ') || 'командная работа, ответственность'}.\n` +
              `2. Подробно расписать опыт работы, сделав упор на достигнутых результатах (например, "увеличил продажи на 20%" или "ускорил разработку").\n\n` +
              `Ваш запрос: "${prompt}"\n` +
              `Отредактируйте ваш профиль, чтобы привлечь больше внимания работодателей!`
      });
    }

    const systemPrompt = `Вы - профессиональный HR-консультант и карьерный коуч. Ваша задача - помочь соискателю составить и улучшить резюме.
Контекст пользователя:
- Желаемая должность: ${profile.desiredPosition || 'не указана'}
- Навыки: ${profile.skills?.join(', ') || 'не указаны'}
- Опыт: ${profile.experience || 'не указан'}
- Образование: ${profile.education || 'не указано'}
- Город: ${profile.city || 'не указан'}

Запрос соискателя: ${prompt}

Предоставьте профессиональный, структурированный, вдохновляющий ответ на РУССКОМ языке. Дайте конкретные текстовые формулировки для резюме (раздел "О себе", описание достижений, ключевые навыки), которые соискатель может скопировать.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
    });

    res.json({
      success: true,
      text: response.text
    });
  } catch (error: any) {
    console.error("Error in AI Resume Assistant:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 2. AI Assistant for Vacancy
app.post('/api/ai/assistant/vacancy', async (req, res) => {
  try {
    const { vacancy, prompt } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        success: true,
        isMock: true,
        text: `[FALLBACK] ИИ-ассистент для работодателя:\n\n` +
              `Для вакансии "${vacancy.title || 'Специалист'}" рекомендуется:\n` +
              `1. Четко прописать KPI и зоны ответственности.\n` +
              `2. Указать вилку зарплаты (сейчас: ${vacancy.salaryFrom || 0} - ${vacancy.salaryTo || 0} ${vacancy.currency || 'RUB'}).\n` +
              `3. Описать стек технологий и навыки: ${vacancy.skills?.join(', ') || 'требования не указаны'}.\n\n` +
              `Ваш запрос к ИИ: "${prompt}"`
      });
    }

    const systemPrompt = `Вы - профессиональный технический писатель и HR-директор. Помогите составить привлекательное описание вакансии.
Контекст вакансии:
- Название: ${vacancy.title || 'не указано'}
- Формат: ${vacancy.workFormat || 'не указан'} (занятость: ${vacancy.typeOfEmployment || 'не указана'})
- Описание: ${vacancy.description || 'не указано'}
- Обязанности: ${vacancy.responsibilities || 'не указаны'}
- Требования: ${vacancy.requirements || 'не указаны'}
- Ключевые навыки: ${vacancy.skills?.join(', ') || 'не указаны'}

Запрос работодателя: ${prompt}

Предоставьте структурированный, продающий текст вакансии на РУССКОМ языке, разбитый на четкие блоки: Обязанности, Требования, Условия, Ключевые слова. Текст должен быть готов к копированию.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
    });

    res.json({
      success: true,
      text: response.text
    });
  } catch (error: any) {
    console.error("Error in AI Vacancy Assistant:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 3. AI Vacancy Matcher (for workers)
app.post('/api/ai/recommend-vacancies', async (req, res) => {
  try {
    const { profile, vacancies } = req.body;
    const ai = getGeminiClient();

    if (!ai || !vacancies || vacancies.length === 0) {
      // Return simple heuristic score if Gemini is not set up
      const recommendations = vacancies.map((v: any) => {
        let score = 50;
        const reasons = ["Базовое совпадение профилей"];
        
        // Simple word matches
        if (profile.desiredPosition && v.title) {
          const posWords = profile.desiredPosition.toLowerCase().split(' ');
          const titleLower = v.title.toLowerCase();
          const matches = posWords.filter((w: string) => w.length > 3 && titleLower.includes(w));
          if (matches.length > 0) {
            score += 30;
            reasons.push(`Совпадение по должности "${v.title}"`);
          }
        }
        
        // Skill overlap
        if (profile.skills && v.skills) {
          const common = profile.skills.filter((s: string) => 
            v.skills.some((vs: string) => vs.toLowerCase() === s.toLowerCase())
          );
          if (common.length > 0) {
            score += Math.min(20, common.length * 5);
            reasons.push(`Общие ключевые навыки: ${common.slice(0, 3).join(', ')}`);
          }
        }

        // City
        if (profile.city && v.city && profile.city.toLowerCase() === v.city.toLowerCase()) {
          score += 10;
          reasons.push(`Один город (${profile.city})`);
        }

        return {
          vacancyId: v.id,
          score: Math.min(100, score),
          reasons: reasons
        };
      });

      return res.json({ success: true, recommendations });
    }

    const systemPrompt = `Вы - интеллектуальный алгоритм мэтчинга вакансий. Проанализируйте профиль соискателя и список доступных вакансий.
Профиль соискателя:
- Желаемая должность: ${profile.desiredPosition || ''}
- Навыки: ${profile.skills?.join(', ') || ''}
- Опыт: ${profile.experience || ''}

Список вакансий (JSON):
${JSON.stringify(vacancies.map((v: any) => ({ id: v.id, title: v.title, description: v.description, skills: v.skills, city: v.city })))}

Вы должны оценить каждую вакансию по шкале от 0 до 100 на соответствие профилю и предоставить до 3 кратких причин (почему подходит или нет) на РУССКОМ языке.
Верните результат СТРОГО в формате JSON как массив объектов:
[
  { "vacancyId": "id_вакансии", "score": 85, "reasons": ["Совпадение по должности", "Навык React востребован", "Подходит под ваш опыт разработки"] }
]`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    let data;
    try {
      data = JSON.parse(response.text || '[]');
    } catch {
      data = [];
    }

    res.json({
      success: true,
      recommendations: data
    });
  } catch (error: any) {
    console.error("Error in AI Vacancies Matcher:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 4. AI Candidate Matcher (for employers)
app.post('/api/ai/recommend-candidates', async (req, res) => {
  try {
    const { vacancy, candidates } = req.body;
    const ai = getGeminiClient();

    if (!ai || !candidates || candidates.length === 0) {
      // Fallback heuristic scoring
      const recommendations = candidates.map((c: any) => {
        let score = 50;
        const reasons = ["Подходит под общие требования"];

        if (vacancy.title && c.desiredPosition) {
          const titleWords = vacancy.title.toLowerCase().split(' ');
          const posLower = c.desiredPosition.toLowerCase();
          const matches = titleWords.filter((w: string) => w.length > 3 && posLower.includes(w));
          if (matches.length > 0) {
            score += 30;
            reasons.push(`Желаемая должность кандидата совпадает с "${vacancy.title}"`);
          }
        }

        if (vacancy.skills && c.skills) {
          const common = vacancy.skills.filter((s: string) => 
            c.skills.some((cs: string) => cs.toLowerCase() === s.toLowerCase())
          );
          if (common.length > 0) {
            score += Math.min(20, common.length * 5);
            reasons.push(`Владеет навыками: ${common.slice(0, 3).join(', ')}`);
          }
        }

        return {
          candidateId: c.id,
          score: Math.min(100, score),
          reasons: reasons
        };
      });

      return res.json({ success: true, recommendations });
    }

    const systemPrompt = `Вы - интеллектуальная система подбора кадров. Проанализируйте требования вакансии и список кандидатов.
Вакансия:
- Название: ${vacancy.title || ''}
- Описание: ${vacancy.description || ''}
- Навыки: ${vacancy.skills?.join(', ') || ''}

Список кандидатов (JSON):
${JSON.stringify(candidates.map((c: any) => ({ id: c.id, name: c.name, desiredPosition: c.desiredPosition, skills: c.skills, experience: c.experience })))}

Оцените каждого кандидата от 0 до 100 на соответствие вакансии и верните до 3 кратких причин мэтчинга на РУССКОМ языке.
Верните результат СТРОГО в формате JSON как массив объектов:
[
  { "candidateId": "id_кандидата", "score": 90, "reasons": ["Глубокий опыт в React", "Знает Node.js на отличном уровне"] }
]`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    let data;
    try {
      data = JSON.parse(response.text || '[]');
    } catch {
      data = [];
    }

    res.json({
      success: true,
      recommendations: data
    });
  } catch (error: any) {
    console.error("Error in AI Candidates Matcher:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 5. Career & AI Interview Chatbot
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { messages, userRole, currentProfile } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        success: true,
        text: `[FALLBACK] Чат-помощник: Привет! Я ваш карьерный консультант. К сожалению, API-ключ Gemini не подключен, но я готов помочь вам смоделировать собеседование или ответить на вопросы по поиску работы. Опишите ваши навыки или вакансию!`
      });
    }

    // Format chat history
    const formattedHistory = messages.map((m: any) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    // Add system instruction as the initial context
    const systemPrompt = `Вы - ИИ Карьерный Консультант и Тренажер Собеседований на платформе поиска работы.
Роль пользователя: ${userRole === 'worker' ? 'Соискатель' : 'Работодатель'}.
Информация о пользователе: ${JSON.stringify(currentProfile || {})}.

Ваша цель:
1. Если пользователь хочет "симуляцию собеседования", начните задавать ему профессиональные вопросы по его должности, комментируйте его ответы и давайте советы по улучшению.
2. Если пользователь работодатель, помогите составить вопросы для собеседования, проанализировать резюме или дать советы по найму.
3. Отвечайте всегда вежливо, профессионально, с поддержкой и на РУССКОМ языке. Направляйте пользователя, помогайте справиться со стрессом собеседований.`;

    // We can use generateContent with systemInstruction or put it in contents
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        ...formattedHistory
      ]
    });

    res.json({
      success: true,
      text: response.text
    });
  } catch (error: any) {
    console.error("Error in AI Chat:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// 6. Image Generation (Imagen 3.0 or fallback)
app.post('/api/ai/generate-image', async (req, res) => {
  try {
    const { prompt, size } = req.body; // size: '1K' | '2K' | '4K' (e.g. mapping to dimensions)
    const ai = getGeminiClient();

    let width = 512;
    let height = 512;
    if (size === '1K') { width = 1024; height = 1024; }
    else if (size === '2K') { width = 1440; height = 1440; }
    else if (size === '4K') { width = 2160; height = 2160; }

    if (!ai) {
      // Visual mock canvas generator using SVG
      const randomColor = Math.floor(Math.random()*16777215).toString(16);
      const randomColor2 = Math.floor(Math.random()*16777215).toString(16);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
        <defs>
          <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#${randomColor}"/>
            <stop offset="100%" stop-color="#${randomColor2}"/>
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)"/>
        <circle cx="${width/2}" cy="${height/2}" r="${width/4}" fill="#ffffff" opacity="0.15"/>
        <text x="50%" y="45%" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="${width/15}px" font-weight="bold">JobSpace</text>
        <text x="50%" y="55%" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="${width/25}px" opacity="0.8">Generative Asset</text>
        <text x="50%" y="65%" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="${width/35}px" opacity="0.5">${size} (${width}x${height})</text>
      </svg>`;
      const base64Svg = Buffer.from(svg).toString('base64');
      const dataUrl = `data:image/svg+xml;base64,${base64Svg}`;
      
      return res.json({
        success: true,
        isMock: true,
        imageUrl: dataUrl
      });
    }

    try {
      // Use Imagen model
      const response = await ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: `${prompt}, professional modern minimal vector digital graphic icon, job portal theme, dark mode aesthetic, high definition`,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '1:1',
        },
      });

      if (response.generatedImages && response.generatedImages[0]) {
        const imageBytes = response.generatedImages[0].image.imageBytes;
        const imageUrl = `data:image/jpeg;base64,${imageBytes}`;
        return res.json({
          success: true,
          imageUrl: imageUrl
        });
      }
    } catch (imgErr) {
      console.warn("Imagen API failed, falling back to Gemini Vision description + SVG fallback", imgErr);
    }

    // Default SVG fallback with custom themed text
    const randomHex = Math.floor(Math.random()*16777215).toString(16);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#111827"/>
      <circle cx="${width/2}" cy="${height/2 - 40}" r="${width/6}" fill="#${randomHex}" opacity="0.6"/>
      <text x="50%" y="80%" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="${width/20}px" font-weight="bold">${prompt.substring(0, 30)}...</text>
      <text x="50%" y="90%" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="${width/30}px">AI Generated Creative Logo (${size})</text>
    </svg>`;
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
    res.json({ success: true, isMock: true, imageUrl: dataUrl });
  } catch (error: any) {
    console.error("Error in AI Image Generation:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Vite server integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
