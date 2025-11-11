
import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = 'gemini-2.5-pro';

const getPrompt = () => `
Transcribe the provided Khmer audio and generate a subtitle file in .srt format. Follow these strict rules:

1. The language is Khmer.
2. Each subtitle entry must contain exactly two Khmer words.
3. For each entry, concatenate the two words without any space in between. For instance, "សួស្តី ពិភពលោក" becomes "សួស្តីពិភពលោក".
4. The timestamps must be perfectly sequential and continuous. The end time of one subtitle must be the exact start time of the next. For example: a subtitle ending at 00:00:03,000 should be followed by one starting at 00:00:03,000.
5. Completely omit the Khmer punctuation mark '។' (khan).
6. Your response must ONLY be the raw SRT content. Do not include any other text, explanations, or code block formatting like \`\`\`srt. Start directly with the number 1.
`;


export async function generateSrtFromAudio(base64Audio: string, mimeType: string): Promise<string> {
    const audioPart = {
        inlineData: {
            data: base64Audio,
            mimeType: mimeType,
        },
    };

    const textPart = {
        text: getPrompt(),
    };
    
    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: [{ parts: [textPart, audioPart] }],
        });

        if (response.text) {
            return response.text;
        } else {
            throw new Error("The API returned an empty response.");
        }
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to generate SRT subtitles. Please check the console for more details.");
    }
}
