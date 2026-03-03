
import { GoogleGenAI, Type } from "@google/genai";
import { Match, AIInsight } from "../types";

export const getMatchInsight = async (match: Match): Promise<AIInsight> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || '';

  if (!apiKey) {
    return {
      analysis: "Add your Gemini API key to enable live strategist insights. You can still place and accept duels normally.",
      confidence: 50,
      prediction: "Undecided",
      suggestedWager: "First-to-score style side bet works well for friend duels."
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `Analyze this sports match and provide betting insights for friends:
  Sport: ${match.sport}
  Teams: ${match.homeTeam} vs ${match.awayTeam}
  Odds: ${JSON.stringify(match.odds)}
  
  Provide a detailed analysis, a confidence score (0-100), a prediction (home/away/draw), and a fun suggested wager.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            prediction: { type: Type.STRING },
            suggestedWager: { type: Type.STRING },
          },
          required: ["analysis", "confidence", "prediction", "suggestedWager"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error fetching AI insight:", error);
    return {
      analysis: "Unable to generate live insights at this moment. Both teams looking strong though!",
      confidence: 50,
      prediction: "Undecided",
      suggestedWager: "Loser buys the next round of drinks!"
    };
  }
};
