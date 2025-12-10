// extract-code.js
const fs = require('fs');
const path = require('path');

const SEPARATOR = '==========SEPARATOR==========';
const OUTPUT_FILE = 'extracted-code.txt';

// Files and directories to exclude
const EXCLUDE_PATTERNS = [
  'node_modules',
  '.next',
  '.git',
  'dist',
  'build',
  'out',
  'extracted-code.txt',
  'extract-code.js',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  '.env',
  '.env.local',
  '.DS_Store',
  '*.log',
];

// File extensions to include
const INCLUDE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.css',
  '.md',
  '.sql',
  '.mjs',
  '.config.ts',
  '.config.js',
  '.config.mjs',
];

// Directories to include even if they might be excluded
const INCLUDE_DIRS = [
  'app',
  'components',
  'lib',
  'features',
  'hooks',
];

function shouldIncludeFile(filePath) {
  // Check if file matches exclude patterns
  for (const pattern of EXCLUDE_PATTERNS) {
    if (filePath.includes(pattern)) {
      return false;
    }
  }

  // Check if file has an included extension
  const ext = path.extname(filePath);
  if (INCLUDE_EXTENSIONS.includes(ext)) {
    return true;
  }

  // Check if file is in an include directory
  for (const dir of INCLUDE_DIRS) {
    if (filePath.includes(dir)) {
      return true;
    }
  }

  // Include files without extension if they're in important directories
  if (!ext && filePath.includes('README')) {
    return true;
  }

  return false;
}

function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const filePath = path.join(dirPath, file);
    
    if (fs.statSync(filePath).isDirectory()) {
      // Skip excluded directories
      if (!EXCLUDE_PATTERNS.some(pattern => filePath.includes(pattern))) {
        arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
      }
    } else {
      if (shouldIncludeFile(filePath)) {
        arrayOfFiles.push(filePath);
      }
    }
  });

  return arrayOfFiles;
}

function extractCode() {
  const rootDir = process.cwd();
  console.log(`Scanning directory: ${rootDir}`);
  
  const allFiles = getAllFiles(rootDir);
  
  // Sort files for consistent output
  allFiles.sort();
  
  console.log(`Found ${allFiles.length} files to extract`);
  
  const output = [];
  
  allFiles.forEach((filePath) => {
    try {
      const relativePath = path.relative(rootDir, filePath);
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Add file path
      output.push(relativePath);
      output.push(''); // Empty line
      output.push(content);
      output.push(''); // Empty line
      output.push(SEPARATOR);
      output.push(''); // Empty line
      
      console.log(`Extracted: ${relativePath}`);
    } catch (error) {
      console.error(`Error reading ${filePath}:`, error.message);
    }
  });
  
  // Write to file
  const outputContent = output.join('\n');
  fs.writeFileSync(OUTPUT_FILE, outputContent, 'utf8');
  
  console.log(`\n✅ Successfully extracted ${allFiles.length} files to ${OUTPUT_FILE}`);
}

// Run the extraction
extractCode();

