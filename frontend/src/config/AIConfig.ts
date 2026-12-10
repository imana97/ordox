// AI Configuration - All LLM settings and prompts
// Edit this file to customize AI behavior without touching the code

// ============================================================================
// STORAGE CONFIGURATION
// ============================================================================

export const STORAGE_KEYS = {
  TEXT_CONFIG: 'llm-text-config',
  IMAGE_CONFIG: 'llm-image-config',
} as const;

// ============================================================================
// DEFAULT API CONFIGURATIONS
// ============================================================================

export const DEFAULT_TEXT_API = {
  url: 'https://api.openai.com/v1',
  placeholder: {
    url: 'https://api.openai.com/v1',
    key: 'sk-...',
  },
} as const;

export const DEFAULT_IMAGE_API = {
  model: 'fal-ai/flux/schnell',
  placeholder: {
    key: 'fal_...',
  },
} as const;

// ============================================================================
// API REQUEST PARAMETERS
// ============================================================================

export const API_PARAMS = {
  styleGeneration: {
    temperature: 0.7,
    maxTokens: 1000,
  },
  promptRefinement: {
    temperature: 0.8,
    maxTokens: 200,
  },
} as const;

// ============================================================================
// IMAGE GENERATION MODELS
// ============================================================================

export const IMAGE_MODELS = [
  {
    id: 'fal-ai/flux/schnell',
    name: 'Flux Schnell (Fast, High Quality)',
    isDefault: true,
  },
  {
    id: 'fal-ai/flux/dev',
    name: 'Flux Dev (Best Quality)',
    isDefault: false,
  },
  {
    id: 'fal-ai/flux-pro',
    name: 'Flux Pro (Professional)',
    isDefault: false,
  },
  {
    id: 'fal-ai/stable-diffusion-v35-large',
    name: 'Stable Diffusion 3.5 Large',
    isDefault: false,
  },
] as const;

// ============================================================================
// AI SYSTEM PROMPTS
// ============================================================================

export const AI_PROMPTS = {
  // Style Generation Prompt
  styleGeneration: {
    systemPrompt: (context: {
      componentType: string;
      parentType?: string;
      currentStyle: Record<string, unknown>;
      userRequest: string;
    }) => `You are a React Native styling expert. Generate a style object (JSON) for a component.

Component Type: ${context.componentType}
${context.parentType ? `Parent Component: ${context.parentType}` : ''}
Current Style: ${JSON.stringify(context.currentStyle, null, 2)}

User Request: ${context.userRequest}

IMPORTANT: 
- Return ONLY valid JSON object for React Native styles
- Use numeric values for dimensions (not strings like "16px")
- Common style properties: backgroundColor, padding, margin, borderRadius, borderWidth, borderColor, flex, flexDirection, alignItems, justifyContent, width, height, fontSize, fontWeight, color, etc.
- Do not include any explanations, just the JSON object
- You can wrap the JSON in a markdown code block if needed`,
  },

  // Image Prompt Refinement
  promptRefinement: {
    systemPrompt: (userPrompt: string) => `You are an AI image prompt expert. Refine the following image generation prompt to make it more detailed, specific, and effective for generating high-quality images.

User's prompt: ${userPrompt}

IMPORTANT:
- Return ONLY the refined prompt, nothing else
- Make it more descriptive and detailed
- Include art style, lighting, composition details if relevant
- Keep it concise but effective (max 2-3 sentences)
- Do NOT include explanations or meta-commentary
- Do NOT wrap in quotes`,
  },
} as const;

// ============================================================================
// IMAGE GENERATION CONFIGURATION
// ============================================================================

export const IMAGE_GENERATION = {
  // Model-specific parameters
  fluxModels: {
    schnell: {
      numInferenceSteps: 4,
    },
    default: {
      numInferenceSteps: 28,
    },
  },
  
  // Default settings
  defaults: {
    numImages: 1,
    format: undefined as 'png' | 'jpeg' | 'webp' | undefined,
  },
} as const;

// ============================================================================
// UI TEXT & PLACEHOLDERS
// ============================================================================

export const UI_TEXT = {
  styleEditor: {
    promptPlaceholder: 'e.g., Make it look like a modern card with shadow and rounded corners',
    configuredText: (componentType: string, parentType?: string) =>
      `Component: ${componentType}${parentType ? `, Parent: ${parentType}` : ''}`,
    notConfiguredText: 'Configure AI in App Settings first',
  },
  
  aiTab: {
    textGenerator: {
      title: 'Text Generator (Style AI)',
      apiUrlLabel: 'API URL',
      apiUrlPlaceholder: 'https://api.openai.com/v1',
      apiUrlHelp: 'OpenAI-compatible API endpoint',
      apiKeyLabel: 'API Key',
      apiKeyPlaceholder: 'sk-...',
      apiKeyHelp: 'Your API key will be stored locally',
      modelLabel: 'Model',
      fetchModelsButton: 'Fetch Models',
      saveButton: 'Save Configuration',
    },
    
    imageGenerator: {
      title: 'Image Generator (Fal.ai)',
      infoText: 'Fal.ai provides high-quality image generation with exact custom dimensions.',
      infoLink: 'https://fal.ai/dashboard',
      infoLinkText: 'fal.ai/dashboard',
      apiKeyLabel: 'Fal.ai API Key',
      apiKeyPlaceholder: 'fal_...',
      apiKeyHelp: 'Your API key will be stored locally',
      modelLabel: 'Model (Optional)',
      modelHelp: 'Default: Flux Schnell (recommended for speed and quality)',
      saveButton: 'Save Configuration',
    },
  },
} as const;

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export const ERROR_MESSAGES = {
  notConfigured: 'LLM not configured. Please configure AI settings first.',
  imageNotConfigured: 'Fal.ai not configured. Please configure AI settings first (only API key is required).',
  noResponse: 'No response from AI',
  invalidStyleObject: 'AI did not return a valid style object',
  fetchModelsFailed: (error: string) => `Failed to fetch models: ${error}`,
  apiRequestFailed: (status: number, message: string) => `API request failed: ${status} - ${message}`,
  styleGenerationFailed: (error: string) => `Style generation failed: ${error}`,
  promptRefinementFailed: (error: string) => `Prompt refinement failed: ${error}`,
  imageGenerationFailed: (error: string) => `Image generation failed: ${error}`,
  noImagesInResponse: 'No images in response',
  noImageUrl: 'No image URL in response',
  fetchImageFailed: (status: number, statusText: string) => 
    `Failed to fetch generated image: ${status} ${statusText}`,
} as const;

// ============================================================================
// SUCCESS MESSAGES
// ============================================================================

export const SUCCESS_MESSAGES = {
  configSaved: 'Text generator configuration saved',
  imageConfigSaved: 'Fal.ai configuration saved',
  styleGenerated: 'Style generated successfully',
  modelsFound: (count: number) => `Found ${count} models`,
} as const;

