#!/usr/bin/env node
/**
 * Digest Generator - Aggregates messages from multiple WhatsApp groups
 * Usage: node digest-aggregated.js
 * Monitors: 6 groups, outputs combined digest
 */

const fs = require('fs');
const path = require('path');

const TARGET_GROUP = '120363407496928531@g.us';
const MEMORY_DIR = '/data/.openclaw/workspace/memory';

const MONITORED_GROUPS = [
  { id: '120363423568802487@g.us', name: 'Main' },
  { id: '120363425032135239@g.us', name: 'Local model' },
  { id: '120363425091941363@g.us', name: 'AI research' },
  { id: '120363425872421416@g.us', name: 'Industry news' },
  { id: '120363423268331920@g.us', name: 'Copilot' },
  { id: '120363422920540316@g.us', name: 'Claude' }
];

const STATE_FILE = '/data/.openclaw/workspace/memory/digest-state-aggregated.json';

// Read state
function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    return {
      lastSummaryTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      groupStates: {}
    };
  }
}

// Write state
function writeState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

// Get messages from JSONL files for a specific group
function getMessagesForGroup(groupId, sinceTime) {
  const messages = [];
  const sinceMs = new Date(sinceTime).getTime();
  
  // Check today's and yesterday's files
  const dates = [
    new Date().toISOString().split('T')[0],
    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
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
          
          // Only include messages from this group, after sinceTime
          if (msg.from === groupId && msgMs > sinceMs) {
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
  const sinceTime = state.lastSummaryTime;
  const sinceMs = new Date(sinceTime).getTime();
  
  const results = [];
  let totalMessages = 0;
  
  for (const group of MONITORED_GROUPS) {
    const messages = getMessagesForGroup(group.id, sinceTime);
    if (messages.length > 0) {
      totalMessages += messages.length;
      results.push({ group: group.name, groupId: group.id, messages });
    }
  }
  
  if (totalMessages === 0) {
    console.log('NO_MESSAGES');
    return;
  }
  
  // Format for agent
  const sinceTimeStr = new Date(sinceTime).toLocaleString('en-US', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  console.log(`📊 **Aggregated Digest** (Since ${sinceTimeStr})\n`);
  console.log(`💬 **Total Messages:** ${totalMessages} across ${results.length} group(s)\n`);
  
  for (const result of results) {
    console.log(`\n--- ${result.group} (${result.messages.length} messages) ---\n`);
    
    result.messages.forEach(msg => {
      const time = new Date(msg.timestamp).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kuala_Lumpur'
      });
      const preview = msg.body.length > 300 ? msg.body.substring(0, 300) + '...' : msg.body;
      console.log(`[${time}] ${preview}\n`);
    });
  }
  
  // Update state
  if (!isDryRun) {
    state.lastSummaryTime = new Date().toISOString();
    writeState(state);
    console.log('\nState updated.');
  }
}

main();
