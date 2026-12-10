/**
 * Extract MaterialCommunityIcons with metadata from official source
 * 
 * Usage: node scripts/extract-icons.js
 * 
 * This script downloads the official meta.json from MaterialDesignIcons
 * and extracts icon names, tags, and aliases for the backend.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Official MDI metadata URL
const META_URL = 'https://raw.githubusercontent.com/Templarian/MaterialDesign/master/meta.json';

// Output path in backend config
const outputPath = path.join(
  __dirname,
  '../backend/src/config/materialCommunityIcons.json'
);

function downloadJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Failed to parse JSON: ' + e.message));
        }
      });
    }).on('error', reject);
  });
}

async function main() {
  console.log('Downloading icon metadata from MaterialDesignIcons...');
  
  const meta = await downloadJson(META_URL);
  console.log(`Downloaded ${meta.length} icons`);
  
  // Extract unique tags for reference
  const allTags = new Set();
  
  // Transform to lighter format: { name, tags, aliases }
  const icons = meta
    .filter(icon => !icon.deprecated)
    .map(icon => {
      // Collect tags
      (icon.tags || []).forEach(tag => allTags.add(tag));
      
      return {
        name: icon.name,
        tags: icon.tags || [],
        aliases: icon.aliases || []
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  
  // Create output with metadata
  const output = {
    _meta: {
      source: 'https://github.com/Templarian/MaterialDesign',
      count: icons.length,
      tagCount: allTags.size,
      generatedAt: new Date().toISOString(),
      usage: 'Use icon names in React Native Paper: icon="icon-name"'
    },
    tags: Array.from(allTags).sort(),
    icons: icons
  };
  
  // Write to output file
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  
  console.log(`\nSuccessfully extracted ${icons.length} icons to ${outputPath}`);
  console.log(`Found ${allTags.size} unique tags`);
  console.log(`\nSample tags: ${Array.from(allTags).slice(0, 10).join(', ')}...`);
  console.log(`Sample icons: ${icons.slice(0, 5).map(i => `${i.name} [${i.tags.join(', ')}]`).join(', ')}...`);
}

main().catch(error => {
  console.error('Error:', error.message);
  process.exit(1);
});

