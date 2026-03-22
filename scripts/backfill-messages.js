#!/usr/bin/env node
/**
 * Backfill messages from log file to JSONL
 * Run this to populate messages-YYYY-MM-DD.jsonl from existing logs
 */

const fs = require('fs');
const path = require('path');

const MEMORY_DIR = '/data/.openclaw/workspace/memory';
const SOURCE_GROUP = '120363423568802487@g.us';

// Get output file for a date
function getOutputFile(date) {
  return path.join(MEMORY_DIR, `messages-${date}.jsonl`);
}

// Extract messages from log file
function extractMessages(logFile, date) {
  const messages = [];
  
  if (!fs.existsSync(logFile)) {
    console.log(`Log file not found: ${logFile}`);
    return messages;
  }
  
  const content = fs.readFileSync(logFile, 'utf8');
  const lines = content.split('\n').filter(line => line.trim());
  
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      
      // Check if this is a web-inbound message from our source group
      // Field "0" contains escaped JSON like {"module":"web-inbound"}
      const moduleInfo = entry[0];
      const messageData = entry[1];
      
      if (moduleInfo && moduleInfo.includes('"module":"web-inbound"') &&
          messageData && messageData.from === SOURCE_GROUP) {
        
        // Extract message data
        const message = {
          id: entry._meta?.correlationId || `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: entry.time || entry._meta?.date,
          body: messageData.body,
          receivedAt: new Date().toISOString()
        };
        
        messages.push(message);
      }
    } catch (e) {
      // Skip malformed lines
    }
  }
  
  return messages;
}

// Main
function main() {
  const dates = [
    new Date().toISOString().split('T')[0],
    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  ];
  
  for (const date of dates) {
    const logFile = `/tmp/openclaw/openclaw-${date}.log`;
    const outputFile = getOutputFile(date);
    
    console.log(`Processing: ${logFile}`);
    
    const messages = extractMessages(logFile, date);
    
    if (messages.length > 0) {
      // Append to file (don't overwrite)
      const existing = fs.existsSync(outputFile) ? fs.readFileSync(outputFile, 'utf8') : '';
      const existingIds = new Set();
      
      // Parse existing to avoid duplicates
      if (existing) {
        const lines = existing.split('\n').filter(l => l.trim());
        for (const line of lines) {
          try {
            const msg = JSON.parse(line);
            existingIds.add(msg.id);
          } catch (e) {}
        }
      }
      
      // Write only new messages
      let newCount = 0;
      for (const msg of messages) {
        if (!existingIds.has(msg.id)) {
          fs.appendFileSync(outputFile, JSON.stringify(msg) + '\n');
          newCount++;
        }
      }
      
      console.log(`  Added ${newCount} new messages to ${outputFile}`);
      console.log(`  Total messages: ${existingIds.size + newCount}`);
    } else {
      console.log(`  No messages found`);
    }
  }
}

main();
