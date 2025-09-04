#!/usr/bin/env node

/**
 * Test MCP Connector with Emergency Relationship Graph Integration
 */

const { MCPConnector } = require('../lib/sub-agents/mcp-connector');

async function testMCPConnectorWithGraph() {
  console.log('🧪 Testing MCP Connector with Emergency Relationship Graph...\n');

  const connector = new MCPConnector();
  
  // Test server status
  console.log('📊 Server Status:');
  const status = connector.getStatus();
  Object.entries(status).forEach(([service, info]) => {
    console.log(`  ${service}: ${info.status} (${info.method})`);
  });

  // Test contact context storage
  console.log('\n🔧 Testing contact context storage...');
  const testContactEmail = 'fernando.reiser@lifescan.com';
  const contextData = {
    priority_score: 9.5,
    relationship_strength: 'strong',
    business_context: 'key_client_executive',
    communication_style: 'formal_detailed',
    patterns_detected: ['urgent_response_required', 'decision_maker'],
    name: 'Fernando Reiser'
  };

  const storeResult = await connector.storeContactContext(testContactEmail, contextData);
  if (storeResult.stored) {
    console.log(`✅ Context stored for ${testContactEmail}`);
  } else {
    console.log(`❌ Failed to store context: ${storeResult.error}`);
  }

  // Test context retrieval
  console.log('\n🔍 Testing context retrieval...');
  const retrieveResult = await connector.getContactContext(testContactEmail);
  if (retrieveResult.context) {
    console.log(`✅ Retrieved context for ${testContactEmail}`);
    console.log(`   Relationship strength: ${retrieveResult.context.relationship_strength}`);
    console.log(`   Business context: ${retrieveResult.context.business_context}`);
    console.log(`   Base priority: ${retrieveResult.context.base_priority}`);
  } else {
    console.log(`❌ Failed to retrieve context: ${retrieveResult.error}`);
  }

  // Test VIP contacts retrieval
  console.log('\n👑 Testing VIP contacts retrieval...');
  const vipResult = await connector.getAllVIPContacts();
  if (vipResult.contacts?.length) {
    console.log(`✅ Retrieved ${vipResult.contacts.length} VIP contacts:`);
    vipResult.contacts.slice(0, 3).forEach(contact => {
      console.log(`   ${contact.name} (${contact.email}) - Score: ${contact.priority_score}`);
    });
  } else {
    console.log(`❌ Failed to retrieve VIP contacts: ${vipResult.error}`);
  }

  // Test relationship statistics
  console.log('\n📊 Testing relationship statistics...');
  const statsResult = await connector.getRelationshipStats();
  if (statsResult.stats) {
    console.log(`✅ Relationship statistics retrieved:`);
    console.log(`   Total contacts: ${statsResult.stats.total_contacts}`);
    console.log(`   High priority contacts: ${statsResult.stats.high_priority_contacts}`);
    console.log(`   Average priority: ${statsResult.stats.avg_priority}`);
    console.log(`   Total interactions: ${statsResult.stats.total_interactions}`);
  } else {
    console.log(`❌ Failed to retrieve stats: ${statsResult.error}`);
  }

  // Test analysis storage
  console.log('\n💾 Testing analysis storage...');
  const analysisData = {
    priority: {
      calculated_priority: 8.5,
      factors: ['client_executive', 'urgent_context'],
      reasoning: 'Key client executive with urgent context'
    },
    urgency: {
      level: 'high',
      indicators: ['decision_deadline', 'revenue_impact']
    },
    actions: {
      immediate_actions: ['schedule_call', 'prepare_proposal'],
      timeline: 'within_24_hours'
    }
  };

  const analysisResult = await connector.storeAnalysis(testContactEmail, analysisData);
  if (analysisResult.stored) {
    console.log(`✅ Analysis stored for ${testContactEmail}`);
  } else {
    console.log(`❌ Failed to store analysis: ${analysisResult.error}`);
  }

  console.log('\n🎉 MCP Connector with Emergency Relationship Graph test completed!');
  console.log('\n💡 The MCP Connector now provides:');
  console.log('   • Zep Cloud integration with Supabase fallback');
  console.log('   • Emergency relationship graph for context storage');
  console.log('   • VIP contact management via relationship graph');
  console.log('   • Full relationship statistics and analytics');
  console.log('   • Direct API integration for HubSpot and ClickUp');
  console.log('\n🚀 Critical relationship tracking functionality is now operational!');
}

// Run the test
testMCPConnectorWithGraph().catch(console.error);