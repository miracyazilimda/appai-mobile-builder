const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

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

export async function generateAppDesign(apiKey: string, idea: string): Promise<string> {
  const response = await fetch(GEMINI_API_URL, {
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

  const result = (await response.json()) as GeminiResponse;
  if (!response.ok) {
    if (response.status === 400 || response.status === 403) {
      throw new Error(
        result.error?.message ??
          'Gemini API anahtarı geçersiz veya API erişimi etkin değil. Google AI Studio ayarlarını kontrol et.'
      );
    }
    if (response.status === 429) {
      throw new Error('Gemini kullanım kotası aşıldı. Biraz bekleyip tekrar dene.');
    }
    throw new Error(result.error?.message ?? `Gemini isteği başarısız oldu (${response.status}).`);
  }

  const text = result.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini bu fikir için taslak oluşturamadı. Fikri değiştirip tekrar dene.');
  }
  return text;
}
