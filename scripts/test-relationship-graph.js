#!/usr/bin/env node

/**
 * Test Emergency Supabase Relationship Graph
 * Tests the replacement for Zep Cloud relationship tracking
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function testRelationshipGraph() {
  console.log('🧪 Testing Emergency Supabase Relationship Graph...\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected to Supabase');
    return;
  }

  console.log('✅ Connected to Supabase relationship graph\n');

  // Test contact context storage
  console.log('🔧 Testing contact context storage...');
  const testContactEmail = 'nathan.sportsman@praetorian.com';
  const contextData = {
    priority_score: 9.2,
    relationship_strength: 'strong',
    business_context: 'key_technical_contact',
    communication_style: 'brief_decisive',
    patterns_detected: ['resolution_pattern', 'all_good_indicator'],
    updated_at: new Date().toISOString()
  };

  const storeResult = await graph.storeContactContext(testContactEmail, contextData);
  if (storeResult.stored) {
    console.log(`✅ Stored context for ${testContactEmail}`);
    console.log(`   Action: ${storeResult.action}`);
  } else {
    console.log(`❌ Failed to store context: ${storeResult.error}`);
  }

  // Test context retrieval
  console.log('\n🔍 Testing context retrieval...');
  const retrieveResult = await graph.getContactContext(testContactEmail);
  if (retrieveResult.context) {
    console.log(`✅ Retrieved context for ${testContactEmail}`);
    console.log(`   Relationship strength: ${retrieveResult.context.relationship_strength}`);
    console.log(`   Business context: ${retrieveResult.context.business_context}`);
    console.log(`   Base priority: ${retrieveResult.context.base_priority}`);
    console.log(`   Patterns detected: ${retrieveResult.context.patterns_detected.join(', ')}`);
  } else {
    console.log(`❌ Failed to retrieve context: ${retrieveResult.error}`);
  }

  // Test interaction storage
  console.log('\n📧 Testing interaction storage...');
  const interactionData = {
    type: 'email',
    subject: 'Test interaction for relationship graph',
    summary: 'Testing the emergency relationship graph implementation',
    urgency: 'medium',
    response_required: false,
    patterns: ['test_pattern'],
    priority_score: 7.5,
    timestamp: new Date().toISOString()
  };

  const interactionResult = await graph.storeInteraction(testContactEmail, interactionData);
  if (interactionResult.stored) {
    console.log(`✅ Stored interaction for ${testContactEmail}`);
  } else {
    console.log(`❌ Failed to store interaction: ${interactionResult.error}`);
  }

  // Test interaction history
  console.log('\n📋 Testing interaction history retrieval...');
  const historyResult = await graph.getInteractionHistory(testContactEmail, 5);
  if (historyResult.interactions) {
    console.log(`✅ Retrieved ${historyResult.interactions.length} interactions`);
    historyResult.interactions.forEach((interaction, index) => {
      console.log(`   ${index + 1}. ${interaction.interaction_type}: ${interaction.subject}`);
    });
  } else {
    console.log(`❌ Failed to retrieve history: ${historyResult.error}`);
  }

  // Test priority update
  console.log('\n🎯 Testing priority update...');
  const priorityResult = await graph.updateContactPriority(testContactEmail, 8.5, 'Increased priority due to urgent project requirements');
  if (priorityResult.updated) {
    console.log(`✅ Updated priority for ${testContactEmail} to 8.5`);
  } else {
    console.log(`❌ Failed to update priority: ${priorityResult.error}`);
  }

  // Test VIP contacts retrieval
  console.log('\n👑 Testing VIP contacts retrieval...');
  const vipResult = await graph.getAllVIPContacts();
  if (vipResult.contacts) {
    console.log(`✅ Retrieved ${vipResult.contacts.length} VIP contacts`);
    vipResult.contacts.slice(0, 3).forEach(contact => {
      console.log(`   ${contact.name} (${contact.email}) - Score: ${contact.priority_score}`);
    });
  } else {
    console.log(`❌ Failed to retrieve VIP contacts: ${vipResult.error}`);
  }

  // Test relationship statistics
  console.log('\n📊 Testing relationship statistics...');
  const statsResult = await graph.getRelationshipStats();
  if (statsResult.stats) {
    console.log(`✅ Relationship statistics:`);
    console.log(`   Total contacts: ${statsResult.stats.total_contacts}`);
    console.log(`   Average priority: ${statsResult.stats.avg_priority}`);
    console.log(`   High priority contacts: ${statsResult.stats.high_priority_contacts}`);
    console.log(`   Total interactions: ${statsResult.stats.total_interactions}`);
    console.log(`   Relationship breakdown:`, statsResult.stats.relationship_breakdown);
  } else {
    console.log(`❌ Failed to retrieve stats: ${statsResult.error}`);
  }

  // Test pattern search
  console.log('\n🔍 Testing relationship pattern search...');
  const searchResult = await graph.searchByRelationshipPattern('resolution_pattern');
  if (searchResult.results) {
    console.log(`✅ Found ${searchResult.results.length} contacts with resolution patterns`);
  } else {
    console.log(`❌ Failed to search patterns: ${searchResult.error}`);
  }

  console.log('\n🎉 Relationship graph test completed!');
  console.log('\n💡 The emergency Supabase relationship graph is now providing:');
  console.log('   • Contact context storage and retrieval');
  console.log('   • Interaction history tracking');  
  console.log('   • Priority management');
  console.log('   • VIP contact management');
  console.log('   • Relationship statistics');
  console.log('   • Pattern-based search');
  console.log('\n🚀 This replaces the Zep Cloud functionality while authentication issues are resolved.');
}

// Run the test
testRelationshipGraph().catch(console.error);