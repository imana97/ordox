import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function countStats(dirPath) {
  let totalLines = 0;
  let totalWords = 0;
  let totalChars = 0;

  function walkDir(dir) {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        walkDir(filePath);
      } else if (stat.isFile()) {
        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n');
        
        totalLines += lines.length;
        totalChars += content.length;
        totalWords += content.split(/\s+/).filter(word => word.length > 0).length;
      }
    });
  }

  walkDir(dirPath);
  return { totalLines, totalWords, totalChars };
}

const srcPath = path.join(__dirname, '..', 'frontend', 'src');
const stats = countStats(srcPath);

console.log('📊 Source Code Statistics');
console.log('========================');
console.log(`Lines:      ${stats.totalLines.toLocaleString()}`);
console.log(`Words:      ${stats.totalWords.toLocaleString()}`);
console.log(`Characters: ${stats.totalChars.toLocaleString()}`);

