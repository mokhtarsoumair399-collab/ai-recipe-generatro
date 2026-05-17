import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const schemaHint = `{
  "title": "string",
  "description": "string",
  "prepTime": number,
  "cookTime": number,
  "servings": number,
  "difficulty": "easy | medium | hard",
  "ingredients": [{ "name": "string", "quantity": number, "unit": "string" }],
  "instructions": ["string"],
  "nutrition": { "calories": number, "protein": number, "carbs": number, "fats": number, "fiber": number },
  "cuisine": "string",
  "dietaryTags": ["string"],
  "imagePromptSuggestion": "string",
  "tips": ["string"]
}`;

const buildPrompt = ({ ingredients, cuisine, dietaryRestrictions, time, servings, skillLevel }) => `
You are a senior recipe developer and nutrition-aware home cooking assistant.
Return only valid JSON. Do not include markdown fences, commentary, or trailing commas.

Create one practical, flavorful recipe from these constraints:
- Ingredients to prioritize: ${ingredients.join(', ')}
- Cuisine: ${cuisine || 'Any'}
- Dietary restrictions: ${dietaryRestrictions.length ? dietaryRestrictions.join(', ') : 'None'}
- Time preference: ${time}
- Servings: ${servings}
- Skill level: ${skillLevel}

Requirements:
- Use normal grocery units and realistic quantities.
- Include exact step-by-step instructions.
- Respect every dietary restriction.
- Nutrition should be an estimate per serving.
- If a pantry ingredient is not enough for a complete dish, add common staples sparingly.
- Make the recipe feel specific, not generic.

JSON shape:
${schemaHint}
`;

const hasUsableGeminiKey = () =>
  env.geminiApiKey && !env.geminiApiKey.includes('your-') && !env.geminiApiKey.includes('replace-');

const modelCandidates = () => [...new Set([env.geminiModel, ...env.geminiFallbackModels])];

const isMissingModelError = (error) => {
  const message = error.message || '';
  return /404|not found|is not found|not supported for generateContent/i.test(message);
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const extractJson = (text) => {
  const cleaned = text.trim().replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start === -1 || end === -1) {
    throw new ApiError(502, 'Gemini returned an invalid recipe response');
  }

  return JSON.parse(cleaned.slice(start, end + 1));
};

const normalizeRecipe = (recipe, fallback) => {
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
        .map((ingredient) => ({
          name: String(ingredient.name || '').trim(),
          quantity: toNumber(ingredient.quantity, 1),
          unit: String(ingredient.unit || 'unit').trim()
        }))
        .filter((ingredient) => ingredient.name)
    : [];

  return {
    title: recipe.title || 'AI Generated Recipe',
    description: recipe.description || '',
    prepTime: toNumber(recipe.prepTime),
    cookTime: toNumber(recipe.cookTime),
    servings: toNumber(recipe.servings, fallback.servings),
    difficulty: ['easy', 'medium', 'hard'].includes(recipe.difficulty) ? recipe.difficulty : 'easy',
    ingredients,
    instructions: Array.isArray(recipe.instructions) ? recipe.instructions.map(String).filter(Boolean) : [],
    nutrition: {
      calories: toNumber(recipe.nutrition?.calories),
      protein: toNumber(recipe.nutrition?.protein),
      carbs: toNumber(recipe.nutrition?.carbs),
      fats: toNumber(recipe.nutrition?.fats),
      fiber: toNumber(recipe.nutrition?.fiber)
    },
    cuisine: recipe.cuisine || fallback.cuisine || 'Any',
    dietaryTags: Array.isArray(recipe.dietaryTags) ? recipe.dietaryTags.map(String) : fallback.dietaryRestrictions,
    imagePromptSuggestion: recipe.imagePromptSuggestion || '',
    tips: Array.isArray(recipe.tips) ? recipe.tips.map(String).filter(Boolean) : []
  };
};

export const generateRecipe = async (input) => {
  if (!hasUsableGeminiKey()) {
    throw new ApiError(503, 'Gemini API key is not configured. Add a real GEMINI_API_KEY to server/.env and restart the server.');
  }

  const genAI = new GoogleGenerativeAI(env.geminiApiKey);
  let text;
  let lastError;

  for (const modelName of modelCandidates()) {
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.75,
        responseMimeType: 'application/json'
      }
    });

    try {
      const response = await model.generateContent(buildPrompt(input));
      text = response.response.text();
      break;
    } catch (error) {
      lastError = error;
      if (!isMissingModelError(error)) {
        break;
      }
    }
  }

  if (!text) {
    const message = lastError?.message || 'Gemini request failed';
    const status = /api key|permission|unauth|forbidden/i.test(message) ? 503 : 502;
    throw new ApiError(status, `Gemini recipe generation failed: ${message}`);
  }

  try {
    return normalizeRecipe(extractJson(text), input);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, 'Unable to parse Gemini recipe response');
  }
};
