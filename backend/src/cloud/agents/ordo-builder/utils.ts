/**
 * Ordo Builder - Utility Functions
 * Helper functions for token counting, image processing, and reference loading
 */

import { countTokens } from '@anthropic-ai/tokenizer';
import * as fs from 'fs';
import * as path from 'path';
import { ORDO_BUILDER_CONFIG } from './config';

// Token counting helper for Anthropic models
export const countTextTokens = (text: string): number => {
  try {
    return countTokens(text);
  } catch {
    // Fallback to estimate if tokenizer fails
    return Math.ceil(text.length / 4);
  }
};

// Result of processing an image - includes both resized data and original dimensions
export interface ProcessedImage {
  base64: string; // Base64 data (without data URL prefix)
  mediaType: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp';
  originalWidth: number;
  originalHeight: number;
  resizedWidth: number;
  resizedHeight: number;
  wasResized: boolean;
}

// Process image: resize to maxDimension and return with original dimensions
// Always resizes if dimensions are known and exceed limit
export const processImage = async (imageData: {
  url?: string;
  base64?: string;
  type?: string;
  width?: number;
  height?: number;
}): Promise<ProcessedImage> => {
  let base64Data: string;
  let mimeType = imageData.type || 'image/png';
  const originalWidth = imageData.width || 0;
  const originalHeight = imageData.height || 0;
  let resizedWidth = originalWidth;
  let resizedHeight = originalHeight;
  let wasResized = false;

  // Get base64 data (from direct base64 or by fetching URL)
  if (imageData.base64) {
    base64Data = imageData.base64.replace(/^data:image\/\w+;base64,/, '');
  } else if (imageData.url) {
    try {
      const response = await fetch(imageData.url);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      base64Data = buffer.toString('base64');
    } catch (error) {
      console.error('[BUILDER] Failed to fetch image:', error);
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Failed to fetch image for conversion');
    }
  } else {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Image must have either url or base64 data');
  }

  // Always try to resize if we have dimensions and longest side exceeds limit
  const { maxDimension } = ORDO_BUILDER_CONFIG.images;
  const longestSide = Math.max(originalWidth, originalHeight);

  if (longestSide > maxDimension && originalWidth > 0 && originalHeight > 0) {
    try {
      const Jimp = require('jimp');
      const imageBuffer = Buffer.from(base64Data, 'base64');

      // Load image with Jimp
      const image = await Jimp.read(imageBuffer);
      const originalSize = imageBuffer.length;

      // Resize longest side to maxDimension, auto-calculate other (maintains aspect ratio)
      if (originalWidth > originalHeight) {
        image.resize(maxDimension, Jimp.AUTO);
      } else {
        image.resize(Jimp.AUTO, maxDimension);
      }

      resizedWidth = image.getWidth();
      resizedHeight = image.getHeight();
      wasResized = true;

      // Convert back to base64
      const resizedBase64 = await image.getBase64Async(Jimp.MIME_PNG);
      base64Data = resizedBase64.replace(/^data:image\/\w+;base64,/, '');
      mimeType = 'image/png';

      const newSize = Buffer.from(base64Data, 'base64').length;
      const savings = Math.round((1 - newSize / originalSize) * 100);

      console.log(
        `[BUILDER] Resized image from ${originalWidth}x${originalHeight} to ${resizedWidth}x${resizedHeight} (saved ~${savings}% bytes)`
      );
    } catch (error) {
      console.warn('[BUILDER] Failed to resize image, using original:', error);
      // Continue with original if resizing fails
    }
  }

  return {
    base64: base64Data,
    mediaType: mimeType as ProcessedImage['mediaType'],
    originalWidth,
    originalHeight,
    resizedWidth,
    resizedHeight,
    wasResized,
  };
};

// Load component reference for the get_component_reference tool
const componentReferencePath = path.join(__dirname, '../../../config/componentReference.json');
let componentReference: Record<string, any> = {};
try {
  componentReference = JSON.parse(fs.readFileSync(componentReferencePath, 'utf-8'));
} catch (error) {
  console.warn('Failed to load componentReference.json:', error);
}

// Load expo plugin reference for the get_expo_plugin_reference tool
const expoPluginReferencePath = path.join(__dirname, '../../../config/expoPluginReference.json');
let expoPluginReference: Record<string, any> = {};
try {
  expoPluginReference = JSON.parse(fs.readFileSync(expoPluginReferencePath, 'utf-8'));
} catch (error) {
  console.warn('Failed to load expoPluginReference.json:', error);
}

export { componentReference, expoPluginReference };

