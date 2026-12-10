/**
 * AI Cloud Functions
 * Handles AI-powered features using OpenRouter and Fal.ai
 */

/// <reference path="../types.d.ts" />

import axios from 'axios';
import { fal } from '@fal-ai/client';
import {
  getOpenRouterClient,
  getModelForUser,
  isOpenRouterConfigured,
} from '../services/openrouterService';


// Configure fal.ai with API key from environment
if (process.env.FAL_AI_API_KEY) {
  fal.config({
    credentials: process.env.FAL_AI_API_KEY,
  });
}

interface FalImage {
  url: string;
  content_type?: string;
}

interface FalResult {
  images: FalImage[];
}

interface QuotaResult {
  plan: any;
  usage: any;
}

/**
 * Check and update text generation quota
 */
async function checkTextQuota(user: any): Promise<QuotaResult> {
  const userWithData = await new Parse.Query(Parse.User)
    .include('userPlan')
    .include('userUsage')
    .get(user.id, { useMasterKey: true });
  
  const plan = userWithData.get('userPlan');
  const usage = userWithData.get('userUsage');
  
  if (!plan || !usage) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'User plan or usage not found');
  }
  
  // Check if usage needs reset
  const resetDate = usage.get('usageResetDate');
  if (resetDate && new Date() > resetDate) {
    usage.set('textGenerationsUsed', 0);
    usage.set('imageGenerationsUsed', 0);
    const newResetDate = new Date();
    newResetDate.setDate(newResetDate.getDate() + 30);
    usage.set('usageResetDate', newResetDate);
    await usage.save(null, { useMasterKey: true });
  }
  
  const limit = plan.get('textGenerationLimit');
  const used = usage.get('textGenerationsUsed');
  
  if (used >= limit) {
    throw new Parse.Error(
      Parse.Error.OPERATION_FORBIDDEN,
      `Text generation quota exceeded. Used: ${used}/${limit}`
    );
  }
  
  return { plan, usage };
}

/**
 * Check and update image generation quota
 */
async function checkImageQuota(user: any): Promise<QuotaResult> {
  const userWithData = await new Parse.Query(Parse.User)
    .include('userPlan')
    .include('userUsage')
    .get(user.id, { useMasterKey: true });
  
  const plan = userWithData.get('userPlan');
  const usage = userWithData.get('userUsage');
  
  if (!plan || !usage) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'User plan or usage not found');
  }
  
  const limit = plan.get('imageGenerationLimit');
  const used = usage.get('imageGenerationsUsed');
  
  if (used >= limit) {
    throw new Parse.Error(
      Parse.Error.OPERATION_FORBIDDEN,
      `Image generation quota exceeded. Used: ${used}/${limit}`
    );
  }
  
  return { plan, usage };
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Call text generation API via OpenRouter
 */
async function callTextAPI(user: any, messages: ChatMessage[], temperature = 0): Promise<string> {
  if (!isOpenRouterConfigured()) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'AI API key not configured');
  }
  
  // Get user's preferred text model
  const model = await getModelForUser('text', user.get('preferredTextModel'));
  
  const response = await getOpenRouterClient().chat.completions.create({
    model,
    messages,
    temperature,
  });
  
  return response.choices[0]?.message?.content || '';
}

/**
 * generateStyle - Generate React Native styles from prompt
 */
Parse.Cloud.define('generateStyle', async (request) => {
  const { prompt, componentType, currentStyle } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!prompt || !componentType) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Prompt and component type are required');
  }
  
  const { plan, usage } = await checkTextQuota(user);
  
  const systemPrompt = `You are a React Native style generator. Generate only valid JSON style objects.
Component type: ${componentType}
Current style: ${JSON.stringify(currentStyle || {})}

Return ONLY a valid JSON object with style properties. No explanations, no markdown, just the JSON.`;
  
  const content = await callTextAPI(user, [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ], 0);
  
  // Extract JSON from response
  const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || content.match(/(\{[\s\S]*\})/);
  const jsonStr = jsonMatch ? jsonMatch[1] : content;
  
  // Increment usage
  usage.increment('textGenerationsUsed', 1);
  await usage.save(null, { useMasterKey: true });
  
  return {
    style: JSON.parse(jsonStr),
    remaining: plan.get('textGenerationLimit') - usage.get('textGenerationsUsed'),
  };
});

/**
 * refinePrompt - Enhance image generation prompts
 */
Parse.Cloud.define('refinePrompt', async (request) => {
  const { prompt } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!prompt) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Prompt is required');
  }
  
  const { plan, usage } = await checkTextQuota(user);
  
  const systemPrompt = `You are an expert at writing prompts for AI image generation. 
Enhance the following prompt to be more detailed, descriptive, and suitable for image generation.
Return only the enhanced prompt, no explanations.`;
  
  const refinedPrompt = await callTextAPI(user, [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ], 0.8);
  
  // Increment usage
  usage.increment('textGenerationsUsed', 1);
  await usage.save(null, { useMasterKey: true });
  
  return {
    refinedPrompt: refinedPrompt.trim(),
    remaining: plan.get('textGenerationLimit') - usage.get('textGenerationsUsed'),
  };
});

/**
 * generateImage - Generate images using fal.ai FLUX Schnell model
 * Saves to AiGeneratedImage class and returns base64 + Parse file URL
 */
Parse.Cloud.define('generateImage', async (request) => {
  const { prompt, width = 256, height = 256 } = request.params;
  
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Prompt is required');
  }
  
  if (!process.env.FAL_AI_API_KEY) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'FAL_AI_API_KEY is not configured');
  }
  
  try {
    // Generate image using fal.ai FLUX Schnell
    const result = await fal.subscribe('fal-ai/flux/schnell', {
      input: {
        prompt: prompt.trim(),
        image_size: {
          width: Math.min(Math.max(width, 64), 2048),
          height: Math.min(Math.max(height, 64), 2048),
        },
        num_images: 1,
      },
      logs: false,
    });
    
    console.log('[FAL.AI] Result:', JSON.stringify(result, null, 2));
    
    // Handle fal.ai response - images may be in result.data.images or result.images
    const data = (result as any).data || result;
    const images = data?.images;
    
    if (!images || images.length === 0) {
      throw new Error('No image generated');
    }
    
    const imageUrl = images[0].url;
    
    // Download the image
    const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);
    const base64 = buffer.toString('base64');
    
    // Create Parse.File from buffer
    const filename = `ai-generated-${Date.now()}.png`;
    const parseFile = new Parse.File(filename, { base64 }, 'image/png');
    await parseFile.save({ useMasterKey: true });
    
    // Save to AiGeneratedImage class
    const AiGeneratedImage = Parse.Object.extend('AiGeneratedImage');
    const aiImage = new AiGeneratedImage();
    aiImage.set('image', parseFile);
    aiImage.set('prompt', prompt.trim());
    aiImage.set('width', width);
    aiImage.set('height', height);
    await aiImage.save(null, { useMasterKey: true });
    
    return {
      base64,
      url: parseFile.url(),
      objectId: aiImage.id,
    };
  } catch (error) {
    console.error('Image generation error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate image';
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, message);
  }
});

/**
 * generateDataStore - Generate MobX store code from description
 */
Parse.Cloud.define('generateDataStore', async (request) => {
  const { storeName, description } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!storeName || !description) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Store name and description are required');
  }
  
  const { plan, usage } = await checkTextQuota(user);
  
  const systemPrompt = `You are a MobX store code generator. Generate a complete TypeScript file with the EXACT class name "${storeName}" that:
1. Includes proper imports for MobX at the top
2. Uses makeAutoObservable(this) in constructor
3. Has descriptive property names with EXPLICIT type annotations
4. Includes action methods for ALL mutations
5. Uses computed getters where appropriate
6. Exports the class for use in the app

CRITICAL: Generate a COMPLETE TypeScript file with imports and exports.
ALWAYS start with: import { makeAutoObservable } from 'mobx';
Class name MUST be exactly "${storeName}"
ALWAYS export the class: export class ${storeName} { ... }`;
  
  const content = await callTextAPI(user, [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: description },
  ], 0);
  
  // Clean up response
  const code = content.replace(/```(?:typescript|ts)?\s*\n?/g, '').replace(/```\s*$/g, '').trim();
  
  // Increment usage
  usage.increment('textGenerationsUsed', 1);
  await usage.save(null, { useMasterKey: true });
  
  return {
    code,
    remaining: plan.get('textGenerationLimit') - usage.get('textGenerationsUsed'),
  };
});

/**
 * dataStoreChatResponse - AI chat for data store editing
 */
Parse.Cloud.define('dataStoreChatResponse', async (request) => {
  const { storeName, currentCode, messages } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!storeName || !currentCode || !messages) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Store name, current code, and messages are required');
  }
  
  const { plan, usage } = await checkTextQuota(user);
  
  const systemPrompt = `You are an AI assistant helping users build MobX stores. The user is working on a store called "${storeName}".

Current store code:
\`\`\`typescript
${currentCode}
\`\`\`

Your role is to:
1. Answer questions about the store code
2. Suggest improvements when asked
3. Generate modified code when the user requests changes

When responding with code changes, respond with JSON:
{
  "type": "code",
  "content": "Brief explanation",
  "improvedCode": "The full modified TypeScript code"
}

For text-only responses:
{
  "type": "text",
  "content": "Your explanation"
}`;
  
  const content = await callTextAPI(user, [
    { role: 'system', content: systemPrompt },
    ...messages,
  ], 0.5);
  
  // Try to parse as JSON
  let result: { type: string; content: string; improvedCode?: string };
  try {
    const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || content.match(/(\{[\s\S]*\})/);
    const jsonStr = jsonMatch ? jsonMatch[1] : content;
    result = JSON.parse(jsonStr);
    
    if (result.improvedCode) {
      result.improvedCode = result.improvedCode
        .replace(/```(?:typescript|ts)?\s*\n?/g, '')
        .replace(/```\s*$/g, '')
        .trim();
    }
  } catch {
    result = { type: 'text', content: content.trim() };
  }
  
  // Increment usage
  usage.increment('textGenerationsUsed', 1);
  await usage.save(null, { useMasterKey: true });
  
  return {
    ...result,
    remaining: plan.get('textGenerationLimit') - usage.get('textGenerationsUsed'),
  };
});
