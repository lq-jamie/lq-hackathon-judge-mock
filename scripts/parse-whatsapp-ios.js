#!/usr/bin/env node
/**
 * WhatsApp iOS Export Parser
 * 
 * Converts iOS WhatsApp chat exports into structured, searchable format.
 * Output: One file per chat per month, organized for QMD indexing.
 * 
 * Usage: node parse-whatsapp-ios.js <input-file-or-dir> [output-dir]
 */

const fs = require('fs');
const path = require('path');

// iOS WhatsApp timestamp regex: [DD/MM/YYYY, HH:MM:SS AM/PM]
const TIMESTAMP_REGEX = /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}:\d{2})\s*(AM|PM)\]/;

// System messages to filter out
const SYSTEM_MESSAGE_PATTERNS = [
  /^Messages and calls are end-to-end encrypted/,
  /^You created the group/,
  /was added$/,
  /^You added/,
  /^You removed/,
  /changed (their phone number|the group name)/,
  /^You turned (on|off) advanced chat privacy/,
  /^This message was edited$/,
  /^This message was deleted$/,
  /^‎[^\n]+ was added$/,  // Unicode-prefixed additions
  /^‎[^\n]+ changed their phone number/,
];

// Media placeholders
const MEDIA_PATTERNS = [
  /image omitted/,
  /document omitted/,
  /video omitted/,
  /audio omitted/,
  /sticker omitted/,
  /contact card omitted/,
  /location omitted/,
];

function isSystemMessage(content) {
  return SYSTEM_MESSAGE_PATTERNS.some(pattern => pattern.test(content));
}

function isMediaOnly(content) {
  return MEDIA_PATTERNS.some(pattern => pattern.test(content)) && 
         content.split('\n').length <= 2;  // Only media, no text
}

function parseMessage(line) {
  const match = line.match(TIMESTAMP_REGEX);
  if (!match) return null;

  const fullTimestamp = match[0];
  const dateStr = match[1];  // DD/MM/YYYY
  const timeStr = match[2];  // HH:MM:SS
  const ampm = match[3];     // AM/PM

  // Parse date components
  const [day, month, year] = dateStr.split('/').map(Number);
  
  // Convert to ISO format for sorting
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  
  // Extract sender and content
  const afterTimestamp = line.slice(fullTimestamp.length).trim();
  
  // Find sender (format: "Sender Name: message content")
  const colonIndex = afterTimestamp.indexOf(':');
  if (colonIndex === -1) return null;
  
  const sender = afterTimestamp.slice(0, colonIndex).trim();
  let content = afterTimestamp.slice(colonIndex + 1).trim();
  
  // Clean up Unicode direction markers that WhatsApp adds
  sender.replace(/^[\u200E\u200F]+/, '').replace(/[\u200E\u200F]+$/, '');
  content = content.replace(/^[\u200E\u200F]+/, '').replace(/[\u200E\u200F]+$/, '');
  
  // Skip if it's just an edit marker on its own line
  if (content === '<This message was edited>') {
    content = '[edited]';
  }

  return {
    timestamp: `${isoDate} ${timeStr} ${ampm}`,
    date: isoDate,
    year,
    month,
    day,
    time: `${timeStr} ${ampm}`,
    sender: sender.replace(/^[\u200E\u200F@\s]+/, '').replace(/[\u200E\u200F]+$/, ''),
    content,
    isSystem: isSystemMessage(content) || SYSTEM_MESSAGE_PATTERNS.some(p => p.test(sender + ': ' + content)),
    hasMedia: MEDIA_PATTERNS.some(p => p.test(content)),
  };
}

function extractChatName(inputPath) {
  // Try to extract chat name from filename
  // Format: "Chat Name.txt" or "WhatsApp Chat - Chat Name.txt"
  const basename = path.basename(inputPath, '.txt');
  
  if (basename.startsWith('WhatsApp Chat - ')) {
    return basename.slice('WhatsApp Chat - '.length).trim();
  }
  
  return basename.trim();
}

function sanitizeFilename(name) {
  return name
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 100);  // Limit length
}

function parseChatFile(inputPath) {
  const content = fs.readFileSync(inputPath, 'utf-8');
  const lines = content.split('\n');
  
  const messages = [];
  let currentMessage = null;
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Check if this is a new message (starts with timestamp)
    const parsed = parseMessage(trimmed);
    
    if (parsed) {
      // Save previous message if exists
      if (currentMessage && !currentMessage.isSystem) {
        messages.push(currentMessage);
      }
      currentMessage = parsed;
    } else if (currentMessage) {
      // This is a continuation of the previous message (multiline)
      currentMessage.content += '\n' + trimmed;
    }
    // If no current message and no timestamp, it's likely file header noise — skip
  }
  
  // Don't forget the last message
  if (currentMessage && !currentMessage.isSystem) {
    messages.push(currentMessage);
  }
  
  return messages;
}

function groupByMonth(messages) {
  const groups = {};
  
  for (const msg of messages) {
    const key = `${msg.year}-${String(msg.month).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(msg);
  }
  
  return groups;
}

function formatAsMarkdown(chatName, messages) {
  const lines = [
    `# ${chatName}`,
    '',
    `Total messages: ${messages.length}`,
    `Date range: ${messages[0]?.date} to ${messages[messages.length - 1]?.date}`,
    '',
    '---',
    '',
  ];
  
  let currentDate = '';
  
  for (const msg of messages) {
    // Add date header when date changes
    if (msg.date !== currentDate) {
      currentDate = msg.date;
      lines.push(`\n## ${currentDate}\n`);
    }
    
    const mediaFlag = msg.hasMedia ? ' [media]' : '';
    lines.push(`**${msg.sender}** (${msg.time})${mediaFlag}:`);
    lines.push(msg.content);
    lines.push('');
  }
  
  return lines.join('\n');
}

function processFile(inputPath, outputDir) {
  console.log(`Processing: ${inputPath}`);
  
  const chatName = extractChatName(inputPath);
  const safeName = sanitizeFilename(chatName);
  
  const messages = parseChatFile(inputPath);
  console.log(`  Found ${messages.length} messages`);
  
  if (messages.length === 0) {
    console.log('  Skipping: no valid messages');
    return;
  }
  
  // Group by month
  const byMonth = groupByMonth(messages);
  
  for (const [monthKey, monthMessages] of Object.entries(byMonth)) {
    const outputFile = path.join(outputDir, `${safeName}-${monthKey}.md`);
    const markdown = formatAsMarkdown(chatName, monthMessages);
    
    fs.writeFileSync(outputFile, markdown, 'utf-8');
    console.log(`  Written: ${outputFile} (${monthMessages.length} messages)`);
  }
}

function main() {
  const inputPath = process.argv[2];
  const outputDir = process.argv[3] || './whatsapp-parsed';
  
  if (!inputPath) {
    console.error('Usage: node parse-whatsapp-ios.js <input-file-or-dir> [output-dir]');
    process.exit(1);
  }
  
  // Create output directory
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const stats = fs.statSync(inputPath);
  
  if (stats.isFile()) {
    processFile(inputPath, outputDir);
  } else if (stats.isDirectory()) {
    const files = fs.readdirSync(inputPath)
      .filter(f => f.endsWith('.txt'))
      .map(f => path.join(inputPath, f));
    
    console.log(`Found ${files.length} chat files\n`);
    
    for (const file of files) {
      processFile(file, outputDir);
      console.log('');
    }
  }
  
  console.log('\nDone. Add this to your OpenClaw config:');
  console.log(`
memory: {
  backend: "qmd",
  qmd: {
    includeDefaultMemory: true,
    paths: [
      { name: "whatsapp-archive", path: "${path.resolve(outputDir)}", pattern: "**/*.md" }
    ]
  }
}`);
}

main();
