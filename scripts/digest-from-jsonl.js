#!/usr/bin/env node
/**
 * Digest Generator - Reads from JSONL file (no log parsing)
 * Usage: node digest-from-jsonl.js [GROUP_ID]
 * Default: 120363423568802487@g.us
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_SOURCE = '120363423568802487@g.us';
const TARGET_GROUP = '120363407496928531@g.us';
const MEMORY_DIR = '/data/.openclaw/workspace/memory';

const SOURCE_GROUP = process.argv[2] || DEFAULT_SOURCE;
const STATE_FILE = `/data/.openclaw/workspace/memory/digest-state-${SOURCE_GROUP.replace('@g.us', '')}.json`;

// Read state
function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    return {
      lastSummaryTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      lastMessageId: null,
      groupId: SOURCE_GROUP,
      targetGroupId: TARGET_GROUP
    };
  }
}

// Write state
function writeState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

// Get messages from JSONL files
function getMessagesSince(sinceTime, sinceId) {
  const messages = [];
  const sinceMs = new Date(sinceTime).getTime();
  
  // Check today's and yesterday's files (Asia/Kuala_Lumpur timezone)
  const dates = [
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }),
    new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' })
  ];
  
  for (const date of dates) {
    const filePath = path.join(MEMORY_DIR, `messages-${date}.jsonl`);
    
    if (!fs.existsSync(filePath)) continue;
    
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        try {
          const msg = JSON.parse(line);
          const msgMs = new Date(msg.timestamp).getTime();
          
          // Only include messages after sinceTime
          // Note: All messages in these JSONL files are from the monitored group
          if (msgMs > sinceMs) {
            messages.push(msg);
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  
  // Sort by timestamp
  return messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

// Main
function main() {
  const isDryRun = process.argv.includes('--dry-run');
  
  if (isDryRun) {
    console.log('Mode: DRY RUN\n');
  }
  
  const state = readState();
  const messages = getMessagesSince(state.lastSummaryTime, state.lastMessageId);
  
  if (messages.length === 0) {
    console.log('NO_MESSAGES');
    return;
  }
  
  // Format for agent
  const sinceTimeStr = new Date(state.lastSummaryTime).toLocaleString('en-US', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  console.log(`Messages from ${SOURCE_GROUP} since ${sinceTimeStr}:\n`);
  console.log(`Total: ${messages.length} messages\n`);
  
  messages.forEach(msg => {
    const time = new Date(msg.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kuala_Lumpur'
    });
    const preview = msg.body.length > 300 ? msg.body.substring(0, 300) + '...' : msg.body;
    console.log(`[${time}] ${preview}\n`);
  });
  
  // Update state
  if (!isDryRun) {
    const lastMsg = messages[messages.length - 1];
    state.lastSummaryTime = new Date().toISOString();
    state.lastMessageId = lastMsg.id;
    writeState(state);
    console.log('\nState updated.');
  }
}

main();
