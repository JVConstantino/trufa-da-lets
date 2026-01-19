import { GoogleGenAI, Type } from "@google/genai";
import { Ingredient, Recipe, Sale } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateMarketingCopy = async (recipe: Recipe): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Write a short, alluring marketing description (in Portuguese) for a chocolate truffle named "${recipe.name}". 
      It sells for R$${recipe.salePrice.toFixed(2)}. 
      Keep it under 200 characters, suitable for Instagram captions.`,
    });
    return response.text || "Delicie-se com nossa trufa especial!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Erro ao gerar descrição.";
  }
};

export const analyzeProfitability = async (
  recipes: Recipe[],
  sales: Sale[],
  ingredients: Ingredient[]
): Promise<string> => {
  try {
    const dataContext = JSON.stringify({
      recipes: recipes.map(r => ({ name: r.name, price: r.salePrice })),
      salesCount: sales.length,
      topSelling: sales.slice(0, 5), // Simplified for context
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a business consultant for a truffle shop. Based on this data: ${dataContext}, give 3 brief bullet points (in Portuguese) on how to improve profitability or which product to focus on.`,
      config: {
        thinkingConfig: { thinkingBudget: 0 } // Disable thinking for faster response on simple analysis
      }
    });

    return response.text || "Sem dados suficientes para análise.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Não foi possível analisar os dados no momento.";
  }
};

export const suggestNewFlavor = async (ingredients: Ingredient[]): Promise<{ name: string; description: string }> => {
  try {
    const ingredientNames = ingredients.map(i => i.name).join(', ');
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on these available ingredients: ${ingredientNames}. Suggest a creative new truffle flavor name and a 1-sentence description in Portuguese.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING }
          }
        }
      }
    });

    const json = JSON.parse(response.text || '{}');
    return {
      name: json.name || "Trufa Surpresa",
      description: json.description || "Uma combinação deliciosa."
    };

  } catch (error) {
    console.error("Gemini Error", error);
    return { name: "Erro", description: "Tente novamente." };
  }
};