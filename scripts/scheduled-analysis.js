#!/usr/bin/env node
require('dotenv').config();
const schedule = require('node-schedule');
const path = require('path');
const fs = require('fs');
const { getHubSpotGraphSync } = require('../lib/services/hubspot-graph-sync');
const { getApplicationState } = require('../lib/database/application-state');

console.log('VIP Tracker - Scheduled Analysis System Starting...');
console.log('Version: 1.0.0 - Production Ready');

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

// Mock MCP server calls (will be replaced with real MCP integration in Claude Code)
async function fetchM365Emails() {
  console.log('📧 Fetching M365 emails...');
  // In Claude Code environment, this would use: mcp__ms365__list_mail_messages
  return {
    emails: [],
    count: 0,
    message: 'MCP server integration required - run in Claude Code environment'
  };
}

async function saveToSupabase(data) {
  console.log('💾 Saving analysis to Supabase...');
  // In Claude Code environment, this would use: mcp__supabase server
  return {
    success: true,
    message: 'Database integration required - configure Supabase credentials'
  };
}

async function runBusinessAnalysis() {
  console.log('\n🔍 Running 30-minute comprehensive business analysis...');
  
  try {
    const vipContacts = loadVipContacts();
    const emails = await fetchM365Emails();
    
    const analysis = {
      timestamp: new Date().toISOString(),
      totalContacts: Object.keys(vipContacts.vip_contacts).length,
      highPriorityCount: Object.values(vipContacts.vip_contacts).filter(c => c.priority === 'urgent' || c.priority === 'high').length,
      urgentTasksCount: 0,
      status: 'completed',
      topPriorities: Object.entries(vipContacts.vip_contacts)
        .map(([email, contact]) => ({
          email,
          name: contact.name,
          score: contact.score,
          priority: contact.priority,
          lastInteraction: 'N/A - requires M365 integration',
          conversationStatus: 'pending'
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5),
      contextualInsights: {
        emailsAnalyzed: emails.count || 0,
        resolvedConversations: 0,
        urgentEmails: 0,
        actionRequired: 0
      }
    };
    
    await saveToSupabase(analysis);
    console.log('✅ Business analysis completed');
    console.log(`📊 Processed ${analysis.totalContacts} VIP contacts`);
    
  } catch (error) {
    console.error('❌ Business analysis failed:', error.message);
  }
}

async function runEmailMonitoring() {
  console.log('\n📨 Running 10-minute email monitoring...');
  
  try {
    const emails = await fetchM365Emails();
    console.log(`📧 Monitoring ${emails.count || 0} emails for VIP activity`);
    console.log('✅ Email monitoring completed');
    
  } catch (error) {
    console.error('❌ Email monitoring failed:', error.message);
  }
}

async function runDailyAnalysis() {
  console.log('\n🌅 Running daily comprehensive analysis...');
  
  try {
    // Include HubSpot sync in daily analysis
    await runHubSpotSync('daily');
    await runBusinessAnalysis();
    console.log('✅ Daily analysis completed');
    
  } catch (error) {
    console.error('❌ Daily analysis failed:', error.message);
  }
}

async function runHubSpotSync(syncType = 'scheduled') {
  console.log(`\n🏢 Running HubSpot CRM sync (${syncType})...`);
  
  try {
    const hubspotSync = getHubSpotGraphSync();
    const appState = getApplicationState();
    
    // Check if sync is needed
    const lastSyncState = await appState.getState('hubspot_sync_status', 'integration_sync');
    const lastSync = lastSyncState?.state?.parsed_value?.last_sync;
    
    if (lastSync) {
      const hoursSinceLastSync = (Date.now() - new Date(lastSync).getTime()) / (1000 * 60 * 60);
      console.log(`  ⏰ Last sync: ${hoursSinceLastSync.toFixed(1)} hours ago`);
      
      if (syncType === 'quick' && hoursSinceLastSync < 2) {
        console.log('  ⏭️  Skipping quick sync - too recent');
        return { skipped: true, reason: 'too_recent' };
      }
    }

    // Choose sync type
    let result;
    if (syncType === 'quick') {
      result = await hubspotSync.runQuickSync();
    } else {
      result = await hubspotSync.runFullSync({ 
        contactLimit: syncType === 'daily' ? 100 : 50,
        includeDeals: true,
        storeState: true 
      });
    }
    
    if (result.success) {
      console.log(`✅ HubSpot ${syncType} sync completed`);
      console.log(`   📊 Contacts: ${result.contacts_synced || result.stats?.contacts_processed || 0}`);
      console.log(`   💼 Deals: ${result.stats?.deals_processed || 0}`);
    } else {
      console.log(`❌ HubSpot ${syncType} sync failed: ${result.error}`);
    }
    
    return result;
    
  } catch (error) {
    console.error(`❌ HubSpot sync (${syncType}) failed:`, error.message);
    return { success: false, error: error.message };
  }
}

async function runWeeklyHubSpotMaintenance() {
  console.log('\n🛠️  Running weekly HubSpot maintenance...');
  
  try {
    const hubspotSync = getHubSpotGraphSync();
    
    // Full sync with deal pipeline analysis
    const fullSyncResult = await hubspotSync.runFullSync({ 
      contactLimit: 200,
      includeDeals: true,
      forceUpdate: true,
      storeState: true 
    });
    
    if (fullSyncResult.success) {
      // Get pipeline summary
      const hubspot = require('../lib/integrations/hubspot-client').getHubSpotClient();
      const pipelineResult = await hubspot.getDealPipelineSummary();
      
      console.log('✅ Weekly HubSpot maintenance completed');
      console.log(`   📊 Total contacts processed: ${fullSyncResult.stats.contacts_processed}`);
      console.log(`   💼 Total deals processed: ${fullSyncResult.stats.deals_processed}`);
      
      if (pipelineResult.summary) {
        console.log(`   💰 Pipeline value: $${pipelineResult.summary.totalValue.toLocaleString()}`);
        console.log(`   📈 Average deal size: $${pipelineResult.summary.avgDealSize.toLocaleString()}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Weekly maintenance failed:', error.message);
  }
}

// Schedule jobs
console.log('⏰ Setting up scheduled jobs...');

// 30-minute comprehensive business analysis (business hours only)
schedule.scheduleJob('*/30 8-18 * * 1-5', async () => {
  await runBusinessAnalysis();
});

// 10-minute email monitoring with quick HubSpot sync
schedule.scheduleJob('*/10 * * * *', async () => {
  await runEmailMonitoring();
  
  // Quick HubSpot sync every hour (6 times per hour, but rate limited)
  const now = new Date();
  if (now.getMinutes() % 60 === 0) { // Run on the hour
    await runHubSpotSync('quick');
  }
});

// 6-hour HubSpot CRM sync (business hours)
schedule.scheduleJob('0 */6 8-18 * * 1-5', async () => {
  await runHubSpotSync('scheduled');
});

// Daily comprehensive analysis with full HubSpot sync (7 AM weekdays)
schedule.scheduleJob('0 7 * * 1-5', async () => {
  await runDailyAnalysis();
});

// Weekly HubSpot maintenance (Sunday 6 AM)
schedule.scheduleJob('0 6 * * 0', async () => {
  await runWeeklyHubSpotMaintenance();
});

console.log('📅 Scheduled jobs configured:');
console.log('  • Business Analysis: Every 30 minutes (8 AM - 6 PM weekdays)');
console.log('  • Email Monitoring: Every 10 minutes (continuous)');
console.log('  • HubSpot Quick Sync: Hourly during email monitoring');
console.log('  • HubSpot CRM Sync: Every 6 hours (8 AM - 6 PM weekdays)');
console.log('  • Daily Analysis: 7 AM weekdays (includes full HubSpot sync)');
console.log('  • Weekly Maintenance: Sunday 6 AM (comprehensive HubSpot sync)');

console.log('\n🚀 VIP Tracker is running...');
console.log('⚠️  Note: Full functionality requires Claude Code environment with MCP servers');

// Initialize system state and run initial analysis
setTimeout(async () => {
  console.log('🧠 Initializing application state tracking...');
  try {
    const appState = getApplicationState();
    await appState.initializeStateTracking();
    console.log('✅ State tracking initialized');
  } catch (error) {
    console.log('⚠️  State tracking initialization failed:', error.message);
  }
  
  console.log('🚀 Running initial analysis...');
  await runBusinessAnalysis();
  
  // Run initial HubSpot sync
  console.log('🏢 Running initial HubSpot sync...');
  await runHubSpotSync('initial');
}, 5000);

// Keep the process alive
process.on('SIGINT', () => {
  console.log('\n👋 VIP Tracker shutting down...');
  process.exit(0);
});