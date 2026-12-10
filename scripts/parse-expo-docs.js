#!/usr/bin/env node

/**
 * Expo SDK Documentation Parser
 * 
 * Parses MDX files from Expo v54.0.0 SDK docs and generates expoPluginReference.json
 * 
 * Usage: node scripts/parse-expo-docs.js <expo-docs-path>
 * Example: node scripts/parse-expo-docs.js ../expo/docs/pages/versions/v54.0.0/sdk
 */

const fs = require('fs');
const path = require('path');

// Default path (can be overridden via CLI arg)
const DEFAULT_EXPO_DOCS_PATH = path.resolve(__dirname, '../../expo/docs/pages/versions/v54.0.0/sdk');
const OUTPUT_PATH = path.resolve(__dirname, '../backend/src/config/expoPluginReference.json');

/**
 * Parse YAML frontmatter from MDX content
 */
function parseFrontmatter(content) {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) return {};
  
  const frontmatter = {};
  const lines = frontmatterMatch[1].split('\n');
  
  for (const line of lines) {
    // Handle simple key: value pairs
    const simpleMatch = line.match(/^(\w+):\s*['"]?([^'"]+)['"]?\s*$/);
    if (simpleMatch) {
      frontmatter[simpleMatch[1]] = simpleMatch[2];
      continue;
    }
    
    // Handle array syntax: key: ['item1', 'item2']
    const arrayMatch = line.match(/^(\w+):\s*\[(.*)\]\s*$/);
    if (arrayMatch) {
      const items = arrayMatch[2].match(/'([^']+)'/g) || [];
      frontmatter[arrayMatch[1]] = items.map(item => item.replace(/'/g, ''));
    }
  }
  
  return frontmatter;
}

/**
 * Extract import statement from API section
 */
function extractImportStatement(content) {
  // Look for import statement in ## API section
  const apiSectionMatch = content.match(/## API[\s\S]*?```(?:js|jsx|ts|tsx)?\n(import[^\n]+)\n/);
  if (apiSectionMatch) {
    return apiSectionMatch[1];
  }
  
  // Fallback: look for any import statement from the package
  const importMatch = content.match(/import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"]/);
  return importMatch ? importMatch[0] : null;
}

/**
 * Extract first usage code example
 */
function extractUsageExample(content) {
  // Look for code block after ## Usage section
  const usageSection = content.match(/## Usage[\s\S]*?```(?:jsx?|tsx?)\n([\s\S]*?)```/);
  if (usageSection) {
    // Limit to reasonable size (first 100 lines)
    const lines = usageSection[1].split('\n').slice(0, 100);
    return lines.join('\n').trim();
  }
  return null;
}

/**
 * Extract Android permissions from <AndroidPermissions> component
 */
function extractAndroidPermissions(content) {
  const match = content.match(/<AndroidPermissions\s+permissions=\{?\[([^\]]+)\]/);
  if (match) {
    const perms = match[1].match(/'([^']+)'/g) || [];
    return perms.map(p => p.replace(/'/g, ''));
  }
  return [];
}

/**
 * Extract iOS permissions from <IOSPermissions> component
 */
function extractIOSPermissions(content) {
  const match = content.match(/<IOSPermissions\s+permissions=\{?\[([^\]]+)\]/);
  if (match) {
    const perms = match[1].match(/'([^']+)'/g) || [];
    return perms.map(p => p.replace(/'/g, ''));
  }
  return [];
}

/**
 * Extract config plugin example from <ConfigPluginExample>
 */
function extractConfigPluginExample(content) {
  const match = content.match(/<ConfigPluginExample>[\s\S]*?```json[^\n]*\n([\s\S]*?)```[\s\S]*?<\/ConfigPluginExample>/);
  if (match) {
    try {
      return JSON.parse(match[1]);
    } catch {
      return match[1].trim();
    }
  }
  return null;
}

/**
 * Extract config plugin properties from <ConfigPluginProperties>
 */
function extractConfigPluginProperties(content) {
  const match = content.match(/<ConfigPluginProperties[\s\S]*?properties=\{\[([\s\S]*?)\]\}/);
  if (!match) return [];
  
  const properties = [];
  // Parse property objects - simplified extraction
  const propMatches = match[1].matchAll(/\{\s*name:\s*'([^']+)'[^}]*description:\s*'([^']+)'[^}]*(?:default:\s*'([^']+)')?[^}]*\}/g);
  
  for (const propMatch of propMatches) {
    properties.push({
      name: propMatch[1],
      description: propMatch[2].replace(/\\n/g, ' ').substring(0, 200),
      default: propMatch[3] || undefined
    });
  }
  
  return properties;
}

/**
 * Parse a single MDX file
 */
function parsePluginFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const frontmatter = parseFrontmatter(content);
  
  // Skip files without packageName (like overview/index files)
  if (!frontmatter.packageName) {
    return null;
  }
  
  const androidPerms = extractAndroidPermissions(content);
  const iosPerms = extractIOSPermissions(content);
  
  const plugin = {
    packageName: frontmatter.packageName,
    title: frontmatter.title || '',
    description: frontmatter.description || '',
    platforms: frontmatter.platforms || [],
    sourceCodeUrl: frontmatter.sourceCodeUrl || null,
    importStatement: extractImportStatement(content),
    usage: extractUsageExample(content),
  };
  
  // Only add permissions if they exist
  if (androidPerms.length > 0 || iosPerms.length > 0) {
    plugin.permissions = {};
    if (androidPerms.length > 0) plugin.permissions.android = androidPerms;
    if (iosPerms.length > 0) plugin.permissions.ios = iosPerms;
  }
  
  // Add config plugin info if available
  const configExample = extractConfigPluginExample(content);
  const configProps = extractConfigPluginProperties(content);
  
  if (configExample || configProps.length > 0) {
    plugin.configPlugin = {};
    if (configExample) plugin.configPlugin.example = configExample;
    if (configProps.length > 0) plugin.configPlugin.properties = configProps;
  }
  
  return plugin;
}

/**
 * Recursively find all MDX files in a directory
 */
function findMdxFiles(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findMdxFiles(fullPath, files);
    } else if (entry.name.endsWith('.mdx')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

/**
 * Main function
 */
function main() {
  const expoDocsPath = process.argv[2] || DEFAULT_EXPO_DOCS_PATH;
  
  console.log(`Parsing Expo SDK docs from: ${expoDocsPath}`);
  console.log(`Output path: ${OUTPUT_PATH}`);
  
  if (!fs.existsSync(expoDocsPath)) {
    console.error(`Error: Expo docs path does not exist: ${expoDocsPath}`);
    process.exit(1);
  }
  
  const mdxFiles = findMdxFiles(expoDocsPath);
  console.log(`Found ${mdxFiles.length} MDX files`);
  
  const plugins = {};
  let parsed = 0;
  let skipped = 0;
  
  for (const filePath of mdxFiles) {
    const fileName = path.basename(filePath, '.mdx');
    try {
      const plugin = parsePluginFile(filePath);
      if (plugin) {
        // Use packageName as key for easy lookup
        plugins[plugin.packageName] = plugin;
        parsed++;
        console.log(`  ✓ ${plugin.packageName}`);
      } else {
        skipped++;
        console.log(`  - Skipped: ${fileName} (no packageName)`);
      }
    } catch (error) {
      console.error(`  ✗ Error parsing ${fileName}: ${error.message}`);
    }
  }
  
  // Ensure output directory exists
  const outputDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  // Write output
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(plugins, null, 2));
  
  console.log(`\nDone!`);
  console.log(`  Parsed: ${parsed} plugins`);
  console.log(`  Skipped: ${skipped} files`);
  console.log(`  Output: ${OUTPUT_PATH}`);
}

main();

