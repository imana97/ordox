/**
 * Icon Search Cloud Functions
 * Provides search functionality for MaterialCommunityIcons
 */

/// <reference path="../types.d.ts" />

import * as fs from 'fs';
import * as path from 'path';

// Load icons data at startup
let iconsData: {
  _meta: { count: number; tagCount: number };
  tags: string[];
  icons: Array<{ name: string; tags: string[]; aliases: string[] }>;
} | null = null;

function loadIconsData() {
  if (iconsData) return iconsData;
  
  try {
    const filePath = path.join(__dirname, '../../config/materialCommunityIcons.json');
    const data = fs.readFileSync(filePath, 'utf8');
    iconsData = JSON.parse(data);
    console.log(`[Icons] Loaded ${iconsData?._meta?.count || 0} icons`);
    return iconsData;
  } catch (error) {
    console.error('[Icons] Failed to load icons data:', error);
    return null;
  }
}

// Pre-load on module initialization
loadIconsData();

/**
 * Search icons by query and/or category
 */
Parse.Cloud.define('searchIcons', async (request) => {
  const { query, category, limit = 20 } = request.params;
  
  const data = loadIconsData();
  if (!data) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Icons data not available');
  }
  
  const maxLimit = Math.min(limit, 50);
  
  // If no query and no category, return categories list
  if (!query && !category) {
    return {
      categories: data.tags,
      totalIcons: data._meta.count,
      message: 'Use query to search or category to browse. Categories listed above.',
    };
  }
  
  let matches = data.icons;
  
  // Filter by category if provided
  if (category) {
    const categoryLower = category.toLowerCase();
    matches = matches.filter(icon => 
      icon.tags.some(tag => tag.toLowerCase().includes(categoryLower))
    );
  }
  
  // Filter by query if provided
  if (query) {
    const queryLower = query.toLowerCase();
    // Normalize query: spaces → hyphens (icon names use hyphens like "arrow-left")
    const queryNormalized = queryLower.replace(/\s+/g, '-');
    // Also create version without hyphens for matching
    const queryNoHyphens = queryLower.replace(/[-\s]+/g, '');
    
    matches = matches.filter(icon => {
      const nameLower = icon.name.toLowerCase();
      const nameNoHyphens = nameLower.replace(/-/g, '');
      
      // Match name (with various normalizations)
      if (nameLower.includes(queryLower)) return true;
      if (nameLower.includes(queryNormalized)) return true;
      if (nameNoHyphens.includes(queryNoHyphens)) return true;
      // Match tags
      if (icon.tags.some(tag => tag.toLowerCase().includes(queryLower))) return true;
      // Match aliases
      if (icon.aliases.some(alias => alias.toLowerCase().includes(queryLower))) return true;
      return false;
    });
    
    // Sort by relevance (exact name match first, then starts with, then contains)
    matches.sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      
      // Exact match first (check both original query and normalized versions)
      if (aName === queryLower || aName === queryNormalized) return -1;
      if (bName === queryLower || bName === queryNormalized) return 1;
      
      // Starts with next (check both original and normalized)
      const aStartsWith = aName.startsWith(queryLower) || aName.startsWith(queryNormalized);
      const bStartsWith = bName.startsWith(queryLower) || bName.startsWith(queryNormalized);
      if (aStartsWith && !bStartsWith) return -1;
      if (bStartsWith && !aStartsWith) return 1;
      
      // Alphabetical for the rest
      return aName.localeCompare(bName);
    });
  }
  
  const totalMatches = matches.length;
  const limitedMatches = matches.slice(0, maxLimit);
  
  return {
    matches: limitedMatches.map(icon => ({
      name: icon.name,
      tags: icon.tags,
      aliases: icon.aliases.length > 0 ? icon.aliases : undefined,
    })),
    totalMatches,
    showing: limitedMatches.length,
    ...(totalMatches > maxLimit && { 
      hint: `Showing ${maxLimit} of ${totalMatches}. Refine your search for better results.` 
    }),
  };
});

