const GEMINI_MODELS_URL =
  'https://generativelanguage.googleapis.com/v1beta/models';

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
    status?: string;
  };
};

type GeminiModelsResponse = {
  models?: Array<{
    name?: string;
    supportedGenerationMethods?: string[];
  }>;
};

function priorityScore(modelName: string): number {
  const name = modelName.toLowerCase();
  if (name.includes('3-flash')) return 100;
  if (name.includes('3-pro')) return 95;
  if (name.includes('2.5-flash')) return 90;
  if (name.includes('2.5-pro')) return 85;
  if (name.includes('2.0-flash')) return 80;
  if (name.includes('flash')) return 70;
  if (name.includes('pro')) return 60;
  return 0;
}

async function findSupportedFlashModel(apiKey: string): Promise<string> {
  const response = await fetch(GEMINI_MODELS_URL, {
    method: 'GET',
    headers: { 'x-goog-api-key': apiKey },
  });
  if (!response.ok) return 'gemini-2.5-flash';

  const result = (await response.json()) as GeminiModelsResponse;
  const candidates = (result.models ?? [])
    .filter((model) =>
      model.supportedGenerationMethods?.includes('generateContent')
    )
    .map((model) => model.name?.replace(/^models\//, '') ?? '')
    .filter((modelName) => {
      if (!modelName) return false;
      return (
        modelName.includes('flash') ||
        modelName.includes('pro') ||
        modelName.includes('gemini')
      );
    })
    .filter((modelName) => !modelName.includes('1.5'))
    .sort((left, right) => priorityScore(right) - priorityScore(left));

  return candidates[0] ?? 'gemini-2.5-flash';
}

export async function generateAppDesign(apiKey: string, idea: string): Promise<string> {
  const listedModel = await findSupportedFlashModel(apiKey);
  const candidateModels = [
    listedModel,
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash',
  ].filter((modelName, index, models) => models.indexOf(modelName) === index);

  let lastError = '';
  for (const model of candidateModels) {
    const apiUrl = `${GEMINI_MODELS_URL}/${model}:generateContent`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Sen AppAI adlı mobil uygulama tasarım yardımcısısın. Aşağıdaki fikri Türkçe olarak kısa ve uygulanabilir bir ürün taslağına dönüştür. Uygulama adı, amacı, ana ekran, temel özellikler ve görsel stil başlıklarını kullan. Ana fikre sadık kal ve var olmayan derleme/indirilebilir uygulama dosyaları üretildiğini iddia etme.\n\nUygulama fikri:\n${idea}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 700,
        },
      }),
    });

    let result: GeminiResponse;
    try {
      result = (await response.json()) as GeminiResponse;
    } catch {
      throw new Error('Gemini yanıtı okunamadı. İnternet bağlantını kontrol edip tekrar dene.');
    }

    if (response.ok) {
      const text = result.candidates
        ?.flatMap((candidate) => candidate.content?.parts ?? [])
        .map((part) => part.text ?? '')
        .join('')
        .trim();

      if (text) return text;
      throw new Error('Gemini bu fikir için taslak oluşturamadı. Fikri değiştirip tekrar dene.');
    }

    lastError =
      result.error?.message ??
      `Gemini isteği başarısız oldu (${response.status}).`;
    const modelUnavailable =
      response.status === 404 ||
      /model.*(not found|not supported)|not found|unsupported/i.test(lastError);
    if (modelUnavailable) continue;

    if (response.status === 429) {
      throw new Error('Gemini kullanım kotası aşıldı. Biraz bekleyip tekrar dene.');
    }
    throw new Error(lastError);
  }

  throw new Error(
    `Gemini API erişilemedi. ${lastError} API anahtarının Gemini API ve Generative Language API kullanımına izin verdiğini kontrol et.`
  );
}
