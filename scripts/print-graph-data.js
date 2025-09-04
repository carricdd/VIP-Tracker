#!/usr/bin/env node

/**
 * Print Sample Data from Emergency Supabase Relationship Graph
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function printGraphData() {
  console.log('🔍 Printing Sample Data from Relationship Graph...\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected');
    return;
  }

  // Print Fernando Reiser's full context
  console.log('👤 FERNANDO REISER - FULL CONTEXT:');
  console.log('==================================');
  const fernandoContext = await graph.getContactContext('fernando.reiser@lifescan.com');
  if (fernandoContext.context) {
    console.log(JSON.stringify(fernandoContext.context, null, 2));
  }

  // Print Nathan Sportsman's interaction history
  console.log('\n📧 NATHAN SPORTSMAN - INTERACTION TIMELINE:');
  console.log('==========================================');
  const nathanHistory = await graph.getInteractionHistory('nathan.sportsman@praetorian.com', 5);
  if (nathanHistory.interactions?.length) {
    nathanHistory.interactions.forEach((interaction, index) => {
      console.log(`\n${index + 1}. ${interaction.interaction_timestamp}`);
      console.log(`   Type: ${interaction.interaction_type}`);
      console.log(`   Subject: ${interaction.subject}`);
      console.log(`   Priority: ${interaction.priority_score}`);
      console.log(`   Response Required: ${interaction.response_required}`);
      console.log(`   Patterns: [${interaction.patterns_detected?.join(', ')}]`);
      if (interaction.content_summary) {
        console.log(`   Summary: "${interaction.content_summary}"`);
      }
    });
  }

  // Print relationship statistics breakdown
  console.log('\n📊 DETAILED RELATIONSHIP STATISTICS:');
  console.log('====================================');
  const stats = await graph.getRelationshipStats();
  if (stats.stats) {
    console.log(JSON.stringify(stats.stats, null, 2));
  }

  // Print all VIP contacts with full details
  console.log('\n👑 ALL VIP CONTACTS - DETAILED VIEW:');
  console.log('===================================');
  const allContacts = await graph.getAllVIPContacts();
  if (allContacts.contacts?.length) {
    allContacts.contacts.forEach((contact, index) => {
      console.log(`\n${index + 1}. ${contact.name} <${contact.email}>`);
      console.log(`   Priority Score: ${contact.priority_score}/10`);
      console.log(`   Relationship Strength: "${contact.relationship_strength}"`);
      console.log(`   Business Context: "${contact.business_context}"`);
      console.log(`   Communication Style: "${contact.communication_style}"`);
      console.log(`   Detected Patterns:`);
      if (contact.patterns_detected?.length) {
        contact.patterns_detected.forEach(pattern => {
          console.log(`     • ${pattern}`);
        });
      } else {
        console.log(`     • No patterns detected`);
      }
      console.log(`   Last Interaction: ${contact.last_interaction}`);
      console.log(`   First Added: ${contact.created_at}`);
    });
  }

  // Print raw database query example
  console.log('\n🗄️  RAW DATABASE QUERY SAMPLE:');
  console.log('==============================');
  const { getSupabaseClient } = require('../lib/database/supabase-client');
  const client = getSupabaseClient();
  
  const { data: recentRecords } = await client.client
    .from('analysis_results')
    .select('id, created_at, status, total_contacts, high_priority_count, top_priorities')
    .in('status', ['relationship_context', 'interaction_history'])
    .order('created_at', { ascending: false })
    .limit(3);

  if (recentRecords?.length) {
    recentRecords.forEach((record, index) => {
      console.log(`\nRecord ${index + 1}:`);
      console.log(`  ID: ${record.id}`);
      console.log(`  Created: ${record.created_at}`);
      console.log(`  Status: ${record.status}`);
      console.log(`  Total Contacts: ${record.total_contacts}`);
      console.log(`  High Priority Count: ${record.high_priority_count}`);
      if (record.top_priorities?.length) {
        console.log(`  Contact Data:`);
        record.top_priorities.forEach(contact => {
          console.log(`    • ${contact.name || contact.email}: ${contact.score} priority`);
          console.log(`      Business: ${contact.business_context}`);
          console.log(`      Relationship: ${contact.relationship_strength}`);
          if (contact.interaction_type) {
            console.log(`      Interaction: ${contact.interaction_type} - "${contact.subject}"`);
          }
        });
      }
    });
  }

  console.log('\n🎯 GRAPH DATABASE INSIGHTS:');
  console.log('===========================');
  console.log(`• Database is actively storing relationship data`);
  console.log(`• ${allContacts.contacts?.length || 0} VIP contacts tracked`);
  console.log(`• ${nathanHistory.interactions?.length || 0} interactions logged for Nathan`);
  console.log(`• Average priority: ${stats.stats?.avg_priority || 0}/10`);
  console.log(`• High priority contacts: ${stats.stats?.high_priority_contacts || 0}`);
  console.log(`• Total relationship data points: ${stats.stats?.total_interactions || 0}`);

  console.log('\n✅ Graph database is operational and contains rich relationship data!');
}

// Run the data print
printGraphData().catch(console.error);