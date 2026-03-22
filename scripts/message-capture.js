#!/usr/bin/env node
/**
 * Message Capture - Real-time log tailing for all 6 groups
 * Tails OpenClaw logs and writes messages to markdown files for QMD indexing
 * Run: docker exec -d 09bbaba605b6 node /data/.openclaw/workspace/scripts/message-capture.js
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// All 6 groups to monitor
const SOURCE_GROUPS = [
  { id: '120363423568802487@g.us', name: 'general' },
  { id: '120363425032135239@g.us', name: 'local-models' },
  { id: '120363425091941363@g.us', name: 'ai-research' },
  { id: '120363425872421416@g.us', name: 'industry-news' },
  { id: '120363423268331920@g.us', name: 'copilot' },
  { id: '120363422920540316@g.us', name: 'claude-code' }
];

const OUTPUT_DIR = '/data/legalquants-all/whatsapp-recent';

// Ensure output directories exist
for (const group of SOURCE_GROUPS) {
  const dir = path.join(OUTPUT_DIR, group.name);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Get today's output file (Asia/Kuala_Lumpur timezone)
function getOutputFile(groupName) {
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
  return path.join(OUTPUT_DIR, groupName, `${date}.md`);
}

// Get today's log file path (Asia/Kuala_Lumpur timezone)
function getLogFile() {
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
  return `/tmp/openclaw/openclaw-${date}.log`;
}

// Get current date string for comparison (Asia/Kuala_Lumpur timezone)
function getTodayString() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

// Current date tracker
let currentDate = getTodayString();

// Check for date rollover (new day)
setInterval(() => {
  const newDate = getTodayString();
  if (newDate !== currentDate) {
    console.log(`Date changed to ${newDate}. Creating new files...`);
    currentDate = newDate;
    // Restart tailing to pick up new log file
    process.exit(0);
  }
}, 60000); // Check every minute

// Escape markdown special characters
function escapeMarkdown(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\*/g, '\\*')
    .replace(/_/g, '\\_')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/</g, '\\<')
    .replace(/>/g, '\\>');
}

// Start tailing the log file
function startTailing() {
  const logFile = getLogFile();
  console.log(`Tailing: ${logFile}`);
  console.log(`Output dir: ${OUTPUT_DIR}`);
  console.log(`Monitoring ${SOURCE_GROUPS.length} groups`);
  console.log('---');

  // Use tail -F to follow log rotation
  const tail = spawn('tail', ['-F', '-n', '0', logFile]);

  let buffer = '';

  tail.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // Keep incomplete line in buffer

    for (const line of lines) {
      if (!line.trim()) continue;

      // Check if this is from any of our source groups
      const matchingGroup = SOURCE_GROUPS.find(g => line.includes(`"from":"${g.id}"`));
      if (!matchingGroup) continue;
      
      try {
        const entry = JSON.parse(line);
        
        // Check if field "0" contains web-inbound module
        const moduleField = entry["0"];
        if (moduleField && typeof moduleField === "string") {
          const moduleData = JSON.parse(moduleField);
          if (moduleData.module !== "web-inbound") continue;
        }
        
        const messageData = entry[1];
        if (!messageData || messageData.from !== matchingGroup.id) continue;
        
        // Format timestamp
        const timestamp = new Date(entry.time || entry._meta?.date);
        const timeStr = timestamp.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kuala_Lumpur'
        });
        
        // Format message
        const body = escapeMarkdown(messageData.body || '');
        const mdLine = `**[${timeStr}] ${matchingGroup.id}:** ${body}\n\n`;
        
        // Append to markdown file
        const outputFile = getOutputFile(matchingGroup.name);
        fs.appendFileSync(outputFile, mdLine);
        
        console.log(`[${timeStr}] ${matchingGroup.name}: ${body.substring(0, 50)}...`);
      } catch (e) {
        // Silently skip malformed lines
      }
    }
  });

  tail.stderr.on('data', (data) => {
    console.error(`Tail error: ${data}`);
  });

  tail.on('close', (code) => {
    console.log(`Tail process exited with code ${code}. Restarting in 5 seconds...`);
    setTimeout(startTailing, 5000);
  });

  // Handle process termination
  process.on('SIGTERM', () => {
    console.log('Received SIGTERM. Shutting down gracefully...');
    tail.kill();
    process.exit(0);
  });

  process.on('SIGINT', () => {
    console.log('Received SIGINT. Shutting down gracefully...');
    tail.kill();
    process.exit(0);
  });
}

// Start
try {
  startTailing();
} catch (e) {
  console.error('Failed to start:', e);
  process.exit(1);
}