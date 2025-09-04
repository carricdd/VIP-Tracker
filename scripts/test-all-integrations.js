/**
 * Comprehensive Test Suite for All Direct API Integrations
 * Tests Supabase, HubSpot, ClickUp, and Zep Cloud direct API clients
 */

require('dotenv').config();
const { getSupabaseClient } = require('../lib/database/supabase-client');
const { getHubSpotClient } = require('../lib/integrations/hubspot-client');
const { getClickUpClient } = require('../lib/integrations/clickup-client');
const { getZepCloudClient } = require('../lib/integrations/zep-cloud-client');

async function testAllIntegrations() {
  console.log('🧪 Comprehensive Integration Test Suite\n');
  console.log('Testing all direct API clients to replace missing MCP servers...\n');
  
  const results = {
    supabase: { connected: false },
    hubspot: { connected: false },
    clickup: { connected: false },
    zep: { connected: false }
  };

  // Test 1: Supabase Database Client
  console.log('1️⃣ Testing Supabase Database Client...');
  try {
    const supabase = getSupabaseClient();
    console.log(`   Connection Status: ${supabase.isConnected() ? '✅' : '❌'}`);
    
    if (supabase.isConnected()) {
      const connectionTest = await supabase.testConnection();
      console.log(`   Database Test: ${connectionTest.connected ? '✅' : '❌'}`);
      
      if (connectionTest.connected) {
        const stats = await supabase.getDatabaseStats();
        console.log(`   Records: ${stats.stats?.total_records || 0} total, ${stats.stats?.recent_24h || 0} recent`);
        results.supabase = { connected: true, records: stats.stats?.total_records };
      } else {
        console.log(`   Error: ${connectionTest.error}`);
        results.supabase = { connected: false, error: connectionTest.error };
      }
    }
  } catch (error) {
    console.log(`   ❌ Supabase test failed: ${error.message}`);
    results.supabase = { connected: false, error: error.message };
  }

  console.log('');

  // Test 2: HubSpot CRM Client  
  console.log('2️⃣ Testing HubSpot CRM Client...');
  try {
    const hubspot = getHubSpotClient();
    console.log(`   Connection Status: ${hubspot.isConnected() ? '✅' : '❌'}`);
    
    if (hubspot.isConnected()) {
      const connectionTest = await hubspot.testConnection();
      console.log(`   API Test: ${connectionTest.connected ? '✅' : '❌'}`);
      
      if (connectionTest.connected) {
        console.log(`   Portal ID: ${connectionTest.accountId}`);
        const usage = await hubspot.getUsageStats();
        if (usage.stats) {
          console.log(`   API Usage: ${usage.stats.usagePercent}% (${usage.stats.currentUsage}/${usage.stats.maxUsage})`);
        }
        results.hubspot = { connected: true, portalId: connectionTest.accountId };
      } else {
        console.log(`   Error: ${connectionTest.error}`);
        results.hubspot = { connected: false, error: connectionTest.error };
      }
    } else {
      console.log('   ⚠️  No API key found in environment variables');
      results.hubspot = { connected: false, error: 'No API key found' };
    }
  } catch (error) {
    console.log(`   ❌ HubSpot test failed: ${error.message}`);
    results.hubspot = { connected: false, error: error.message };
  }

  console.log('');

  // Test 3: ClickUp Task Management Client
  console.log('3️⃣ Testing ClickUp Task Management Client...');
  try {
    const clickup = getClickUpClient();
    console.log(`   Connection Status: ${clickup.isConnected() ? '✅' : '❌'}`);
    
    if (clickup.isConnected()) {
      const connectionTest = await clickup.testConnection();
      console.log(`   API Test: ${connectionTest.connected ? '✅' : '❌'}`);
      
      if (connectionTest.connected) {
        console.log(`   User: ${connectionTest.user?.username || connectionTest.user?.email}`);
        const teams = await clickup.getTeams();
        console.log(`   Teams: ${teams.teams?.length || 0}`);
        results.clickup = { 
          connected: true, 
          user: connectionTest.user?.username,
          teams: teams.teams?.length 
        };
      } else {
        console.log(`   Error: ${connectionTest.error}`);
        results.clickup = { connected: false, error: connectionTest.error };
      }
    } else {
      console.log('   ⚠️  No API token found in environment variables');
      results.clickup = { connected: false, error: 'No API token found' };
    }
  } catch (error) {
    console.log(`   ❌ ClickUp test failed: ${error.message}`);
    results.clickup = { connected: false, error: error.message };
  }

  console.log('');

  // Test 4: Zep Cloud Knowledge Graph Client
  console.log('4️⃣ Testing Zep Cloud Knowledge Graph Client...');
  try {
    const zep = getZepCloudClient();
    console.log(`   Connection Status: ${zep.isConnected() ? '✅' : '❌'}`);
    
    if (zep.isConnected()) {
      const connectionTest = await zep.testConnection();
      console.log(`   API Test: ${connectionTest.connected ? '✅' : '❌'}`);
      
      if (connectionTest.connected) {
        console.log(`   Project: ${connectionTest.project?.name}`);
        const sessions = await zep.getAllVIPSessions();
        console.log(`   VIP Sessions: ${sessions.sessions?.length || 0}`);
        results.zep = { 
          connected: true, 
          project: connectionTest.project?.name,
          sessions: sessions.sessions?.length 
        };
      } else {
        console.log(`   Error: ${connectionTest.error}`);
        results.zep = { connected: false, error: connectionTest.error };
      }
    } else {
      console.log('   ⚠️  No API credentials found in environment variables');
      results.zep = { connected: false, error: 'No credentials found' };
    }
  } catch (error) {
    console.log(`   ❌ Zep Cloud test failed: ${error.message}`);
    results.zep = { connected: false, error: error.message };
  }

  console.log('');

  // Test 5: Integration Workflow Test
  console.log('5️⃣ Testing Integration Workflow...');
  if (results.supabase.connected) {
    console.log('   ✅ Supabase: Database operations ready');
    
    // Test storing sample VIP analysis
    try {
      const sampleAnalysis = {
        priority: { calculated_priority: 8.5 },
        patterns: { patterns_detected: ['integration_test'] },
        relationship: { relationship_strength: 'strong' },
        context: { business_situation: 'testing' },
        actions: { immediate_actions: ['verify_integration'] }
      };
      
      const supabase = getSupabaseClient();
      const storeResult = await supabase.storeAnalysis('integration-test@example.com', sampleAnalysis);
      console.log(`   ✅ Sample analysis storage: ${storeResult.stored ? 'SUCCESS' : 'FAILED'}`);
      
    } catch (error) {
      console.log(`   ❌ Workflow test failed: ${error.message}`);
    }
  }

  if (results.zep.connected) {
    console.log('   ✅ Zep: Knowledge graph operations ready');
    
    // Test storing sample context
    try {
      const zep = getZepCloudClient();
      const contextResult = await zep.storeContactContext('integration-test@example.com', {
        priority_score: 8.5,
        relationship_strength: 'strong',
        business_context: 'integration_testing',
        communication_style: 'technical',
        patterns_detected: ['integration_test'],
        updated_at: new Date().toISOString()
      });
      console.log(`   ✅ Sample context storage: ${contextResult.stored ? 'SUCCESS' : 'FAILED'}`);
      
    } catch (error) {
      console.log(`   ❌ Zep workflow test failed: ${error.message}`);
    }
  }

  // Summary Report
  console.log('\n📊 INTEGRATION TEST SUMMARY');
  console.log('=' .repeat(50));
  
  const serviceStatus = [
    ['Service', 'Status', 'Details'],
    ['Supabase', results.supabase.connected ? '✅ Connected' : '❌ Failed', 
     results.supabase.connected ? `${results.supabase.records} records` : results.supabase.error],
    ['HubSpot', results.hubspot.connected ? '✅ Connected' : '❌ Failed',
     results.hubspot.connected ? `Portal: ${results.hubspot.portalId}` : results.hubspot.error],  
    ['ClickUp', results.clickup.connected ? '✅ Connected' : '❌ Failed',
     results.clickup.connected ? `${results.clickup.teams} teams` : results.clickup.error],
    ['Zep Cloud', results.zep.connected ? '✅ Connected' : '❌ Failed',
     results.zep.connected ? `${results.zep.sessions} sessions` : results.zep.error]
  ];

  serviceStatus.forEach(([service, status, details], index) => {
    if (index === 0) {
      console.log(`${service.padEnd(12)} ${status.padEnd(15)} ${details}`);
      console.log('-'.repeat(50));
    } else {
      console.log(`${service.padEnd(12)} ${status.padEnd(15)} ${details}`);
    }
  });

  const connectedCount = Object.values(results).filter(r => r.connected).length;
  const totalServices = Object.keys(results).length;
  
  console.log('\n🎯 READINESS ASSESSMENT');
  console.log(`Integration Status: ${connectedCount}/${totalServices} services operational`);
  
  if (connectedCount >= 2) {
    console.log('✅ VIP Tracker can operate with current integrations');
    if (results.supabase.connected) {
      console.log('   • Database persistence: READY');
    }
    if (results.hubspot.connected) {
      console.log('   • CRM integration: READY');
    }
    if (results.clickup.connected) {
      console.log('   • Task management: READY');  
    }
    if (results.zep.connected) {
      console.log('   • Knowledge graph: READY');
    }
  } else {
    console.log('⚠️  Limited functionality - some integrations missing');
  }

  console.log('\n🔑 NEXT STEPS:');
  if (!results.hubspot.connected && results.hubspot.error === 'No API key found') {
    console.log('   • Obtain HubSpot API key for CRM integration');
  }
  if (!results.clickup.connected && results.clickup.error.includes('Token invalid')) {
    console.log('   • Refresh ClickUp API token');
  }
  if (!results.zep.connected && results.zep.error === 'No credentials found') {
    console.log('   • Configure Zep Cloud API credentials');
  }

  return results;
}

// Run the comprehensive test
if (require.main === module) {
  testAllIntegrations()
    .then(results => {
      const connectedCount = Object.values(results).filter(r => r.connected).length;
      process.exit(connectedCount >= 1 ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Integration test suite failed:', error.message);
      process.exit(1);
    });
}

module.exports = { testAllIntegrations };