#!/usr/bin/env node
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { ZepKnowledgeManager } = require('./zep-integration');

console.log('🧠 Enhanced Contextual Email Analysis');
console.log('=====================================\n');

// Load VIP contacts configuration
function loadVipContacts() {
  try {
    const configPath = path.join(__dirname, '..', 'config', 'vip-contacts.json');
    const configData = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(configData);
  } catch (error) {
    console.error('Error loading VIP contacts:', error.message);
    return { vip_contacts: {} };
  }
}

// Enhanced contextual analysis with pattern recognition
function analyzeEmailContext(email, vipContacts) {
  const analysis = {
    from: email.from || 'unknown',
    subject: email.subject || 'No subject',
    content: email.content || '',
    urgencyLevel: 'normal',
    actionRequired: false,
    conversationStatus: 'active',
    vipScore: 0,
    patterns: []
  };

  // VIP scoring
  if (vipContacts.vip_contacts[analysis.from]) {
    const contact = vipContacts.vip_contacts[analysis.from];
    analysis.vipScore = contact.score;
    analysis.tier = contact.tier;
    analysis.priority = contact.priority;
  }

  // Nathan Sportsman resolution pattern
  if (analysis.from.includes('nathan.sportsman@praetorian.com')) {
    if (analysis.content.toLowerCase().includes('all good man') || 
        analysis.content.toLowerCase().includes('all good')) {
      analysis.conversationStatus = 'resolved';
      analysis.urgencyLevel = 'none';
      analysis.actionRequired = false;
      analysis.patterns.push('nathan_resolution_pattern');
    }
  }

  // General urgency indicators
  const urgentWords = ['urgent', 'asap', 'immediately', 'emergency', 'critical'];
  const questionMarks = (analysis.content.match(/\?/g) || []).length;
  
  if (urgentWords.some(word => analysis.content.toLowerCase().includes(word))) {
    analysis.urgencyLevel = 'high';
    analysis.actionRequired = true;
    analysis.patterns.push('urgency_keywords');
  }

  if (questionMarks > 2) {
    analysis.actionRequired = true;
    analysis.patterns.push('multiple_questions');
  }

  // Resolution indicators
  const resolutionWords = ['thanks', 'resolved', 'completed', 'done', 'finished'];
  if (resolutionWords.some(word => analysis.content.toLowerCase().includes(word))) {
    analysis.conversationStatus = 'likely_resolved';
    analysis.patterns.push('resolution_indicators');
  }

  return analysis;
}

// Mock email data for testing
const mockEmails = [
  {
    from: 'nathan.sportsman@praetorian.com',
    subject: 'Re: Security Assessment Update',
    content: 'Thanks for the update. All good man, looks like everything is on track.'
  },
  {
    from: 'fernando.reiser@lifescan.com',
    subject: 'URGENT: Q4 Integration Timeline',
    content: 'Can we expedite the timeline? What are the blockers? When can we expect delivery?'
  },
  {
    from: 'test@example.com',
    subject: 'Project Status',
    content: 'The project has been completed successfully. Thanks for all your help!'
  }
];

async function runFullAnalysis() {
  console.log('🔄 Loading VIP contacts...');
  const vipContacts = loadVipContacts();
  
  console.log('🧠 Initializing Zep knowledge manager...');
  const zepManager = new ZepKnowledgeManager();
  
  console.log(`📧 Analyzing ${mockEmails.length} sample emails...\n`);
  
  const results = {
    totalEmails: mockEmails.length,
    resolvedConversations: 0,
    urgentEmails: 0,
    actionRequired: 0,
    vipEmails: 0,
    analyses: [],
    zepContextStored: 0
  };

  for (const [index, email] of mockEmails.entries()) {
    console.log(`📨 Email ${index + 1}: ${email.subject}`);
    console.log(`   From: ${email.from}`);
    
    let analysis = analyzeEmailContext(email, vipContacts);
    
    // Enhance with Zep context
    analysis = await zepManager.enhanceAnalysisWithContext(email, analysis);
    
    console.log(`   Status: ${analysis.conversationStatus}`);
    console.log(`   Urgency: ${analysis.urgencyLevel}`);
    console.log(`   VIP Score: ${analysis.vipScore}`);
    console.log(`   Action Required: ${analysis.actionRequired ? 'Yes' : 'No'}`);
    if (analysis.patterns.length > 0) {
      console.log(`   Patterns: ${analysis.patterns.join(', ')}`);
    }
    if (analysis.relationshipInsights) {
      console.log(`   Relationship: ${analysis.relationshipInsights.strength} (${analysis.relationshipInsights.totalInteractions} interactions)`);
    }
    
    // Store conversation context in Zep
    const vipContact = vipContacts.vip_contacts[email.from];
    const zepResult = await zepManager.storeConversationContext(email, analysis, vipContact);
    if (zepResult.success) {
      results.zepContextStored++;
    }
    
    console.log('');

    // Update counters
    if (analysis.conversationStatus === 'resolved' || analysis.conversationStatus === 'likely_resolved') {
      results.resolvedConversations++;
    }
    if (analysis.urgencyLevel === 'high') {
      results.urgentEmails++;
    }
    if (analysis.actionRequired) {
      results.actionRequired++;
    }
    if (analysis.vipScore > 0) {
      results.vipEmails++;
    }

    results.analyses.push(analysis);
  }

  // Build relationship graph from Zep data  
  const relationshipGraph = await zepManager.buildRelationshipGraph();
  
  console.log('📊 Analysis Summary');
  console.log('===================');
  console.log(`Total Emails: ${results.totalEmails}`);
  console.log(`Resolved Conversations: ${results.resolvedConversations}`);
  console.log(`Urgent Emails: ${results.urgentEmails}`);
  console.log(`Action Required: ${results.actionRequired}`);
  console.log(`VIP Emails: ${results.vipEmails}`);
  console.log(`Zep Context Stored: ${results.zepContextStored}`);
  
  console.log('\n🎯 Pattern Recognition Test Results:');
  const nathanPattern = results.analyses.find(a => a.patterns.includes('nathan_resolution_pattern'));
  if (nathanPattern) {
    console.log('✅ Nathan Sportsman resolution pattern detected successfully');
  }
  
  const urgencyPattern = results.analyses.find(a => a.patterns.includes('urgency_keywords'));
  if (urgencyPattern) {
    console.log('✅ Urgency keyword detection working');
  }

  console.log('\n✨ Contextual analysis completed successfully!');
  console.log('⚠️  Note: Using mock data - connect to M365 in Claude Code for real emails');

  return results;
}

// Run the analysis
if (require.main === module) {
  runFullAnalysis().catch(error => {
    console.error('❌ Analysis failed:', error.message);
    process.exit(1);
  });
}

module.exports = { analyzeEmailContext, runFullAnalysis };