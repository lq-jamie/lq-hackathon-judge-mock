#!/usr/bin/env node
/**
 * Digest Cron Grep - Generates digest by grepping OpenClaw logs directly
 * No persistent process needed - runs on cron schedule
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const CONFIG = {
  sourceGroups: [
    '120363423568802487@g.us',  // Original monitored group
    '120363425032135239@g.us',  // Local model
    '120363425091941363@g.us',  // AI research
    '120363425872421416@g.us',  // Industry news
    '120363423268331920@g.us',  // Copilot
    '120363422920540316@g.us'   // Claude
  ],
  targetGroup: '120363407496928531@g.us',
  stateFile: '/data/.openclaw/workspace/memory/digest-state-grep.json',
  logDir: '/tmp/openclaw',
  dryRun: process.argv.includes('--dry-run')
};

// Read state file or return default
function readState() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG.stateFile, 'utf8'));
  } catch (e) {
    // Default: 2 hours ago
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    return {
      lastDigestTime: twoHoursAgo,
      totalMessages: 0
    };
  }
}

// Write state file
function writeState(state) {
  fs.writeFileSync(CONFIG.stateFile, JSON.stringify(state, null, 2));
}

// Get log files for today and yesterday
function getLogFiles() {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  const files = [];
  const todayLog = path.join(CONFIG.logDir, `openclaw-${today}.log`);
  const yesterdayLog = path.join(CONFIG.logDir, `openclaw-${yesterday}.log`);
  
  if (fs.existsSync(yesterdayLog)) files.push(yesterdayLog);
  if (fs.existsSync(todayLog)) files.push(todayLog);
  
  return files;
}

// Extract messages from log files
function extractMessages(logFiles, sinceTime) {
  const messages = [];
  const sinceMs = new Date(sinceTime).getTime();
  
  for (const logFile of logFiles) {
    try {
      const content = fs.readFileSync(logFile, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        try {
          const entry = JSON.parse(line);
          
          // Check if web-inbound from source group
          // Field "0" contains escaped JSON like {"module":"web-inbound"}
          const moduleInfo = entry["0"];
          const messageData = entry["1"];
          
          if (moduleInfo && moduleInfo.includes('"module":"web-inbound"') &&
              messageData && CONFIG.sourceGroups.includes(messageData.from)) {
            
            const msgTime = new Date(entry.time).getTime();
            
            // Only include messages after sinceTime
            if (msgTime > sinceMs) {
              messages.push({
                id: entry._meta?.correlationId || `msg-${msgTime}`,
                timestamp: entry.time,
                body: messageData.body,
                receivedAt: new Date().toISOString()
              });
            }
          }
        } catch (e) {
          // Skip malformed lines
        }
      }
    } catch (e) {
      console.error(`Error reading ${logFile}:`, e.message);
    }
  }
  
  // Sort by timestamp
  return messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

// Format messages for output
function formatMessages(messages, sinceTime) {
  if (messages.length === 0) {
    return 'NO_MESSAGES';
  }
  
  const dateStr = new Date().toLocaleDateString('en-US', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  
  let output = `📋 **Daily Digest** (${dateStr})\n\n`;
  output += `💬 **Messages Today:** ${messages.length}\n\n`;
  output += `📝 **Summary:**\n`;
  
  messages.forEach(msg => {
    const time = new Date(msg.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kuala_Lumpur'
    });
    const preview = msg.body.length > 300 ? msg.body.substring(0, 300) + '...' : msg.body;
    output += `[${time}] ${preview}\n\n`;
  });
  
  return output;
}

// Main function
function main() {
  if (CONFIG.dryRun) {
    console.log('Mode: DRY RUN\n');
  }
  
  // Read state
  const state = readState();
  
  // Get log files
  const logFiles = getLogFiles();
  
  if (logFiles.length === 0) {
    console.log('NO_LOG_FILES');
    process.exit(0);
  }
  
  if (CONFIG.dryRun) {
    console.log(`Checking log files: ${logFiles.join(', ')}`);
    console.log(`Last digest time: ${state.lastDigestTime}`);
  }
  
  // Extract messages
  const messages = extractMessages(logFiles, state.lastDigestTime);
  
  if (CONFIG.dryRun) {
    console.log(`Found ${messages.length} new messages`);
  }
  
  if (messages.length === 0) {
    console.log('NO_MESSAGES');
    process.exit(0);
  }
  
  // Format output
  const output = formatMessages(messages, state.lastDigestTime);
  console.log(output);
  
  // Update state
  if (!CONFIG.dryRun) {
    const lastMsg = messages[messages.length - 1];
    state.lastDigestTime = new Date().toISOString();
    state.totalMessages += messages.length;
    writeState(state);
    
    if (CONFIG.dryRun) {
      console.log('\nState updated.');
    }
  }
}

main();
