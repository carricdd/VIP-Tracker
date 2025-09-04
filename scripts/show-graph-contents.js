#!/usr/bin/env node

/**
 * Show Contents of Emergency Supabase Relationship Graph
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function showGraphContents() {
  console.log('🔍 Exploring Emergency Supabase Relationship Graph Contents...\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected to Supabase');
    return;
  }

  console.log('✅ Connected to Supabase relationship graph\n');

  // Show all VIP contacts
  console.log('👑 VIP CONTACTS:');
  console.log('================');
  const contactsResult = await graph.getAllVIPContacts();
  if (contactsResult.contacts?.length) {
    contactsResult.contacts.forEach((contact, index) => {
      console.log(`${index + 1}. ${contact.name} (${contact.email})`);
      console.log(`   Priority Score: ${contact.priority_score}`);
      console.log(`   Relationship: ${contact.relationship_strength}`);
      console.log(`   Business Context: ${contact.business_context}`);
      console.log(`   Communication Style: ${contact.communication_style}`);
      console.log(`   Patterns: [${contact.patterns_detected?.join(', ')}]`);
      console.log(`   Last Interaction: ${contact.last_interaction}`);
      console.log(`   Created: ${contact.created_at}`);
      console.log('');
    });
  } else {
    console.log('   No VIP contacts found');
  }

  // Show relationship statistics
  console.log('📊 RELATIONSHIP STATISTICS:');
  console.log('============================');
  const statsResult = await graph.getRelationshipStats();
  if (statsResult.stats) {
    console.log(`Total Contacts: ${statsResult.stats.total_contacts}`);
    console.log(`Average Priority: ${statsResult.stats.avg_priority}`);
    console.log(`High Priority Contacts (≥8.0): ${statsResult.stats.high_priority_contacts}`);
    console.log(`Total Interactions: ${statsResult.stats.total_interactions}`);
    console.log('\nRelationship Breakdown:');
    console.log(`  Strong: ${statsResult.stats.relationship_breakdown.strong}`);
    console.log(`  Developing: ${statsResult.stats.relationship_breakdown.developing}`);
    console.log(`  Weak: ${statsResult.stats.relationship_breakdown.weak}`);
    console.log(`  Unknown: ${statsResult.stats.relationship_breakdown.unknown}`);
  } else {
    console.log('   No statistics available');
  }

  // Show interaction history for each contact
  console.log('\n📧 INTERACTION HISTORIES:');
  console.log('=========================');
  if (contactsResult.contacts?.length) {
    for (const contact of contactsResult.contacts) {
      console.log(`\n${contact.name} (${contact.email}):`);
      const historyResult = await graph.getInteractionHistory(contact.email, 10);
      if (historyResult.interactions?.length) {
        historyResult.interactions.forEach((interaction, index) => {
          console.log(`  ${index + 1}. [${interaction.interaction_type}] ${interaction.subject}`);
          console.log(`     Priority: ${interaction.priority_score} | Urgency: ${interaction.urgency_level}`);
          console.log(`     Response Required: ${interaction.response_required}`);
          console.log(`     Patterns: [${interaction.patterns_detected?.join(', ')}]`);
          console.log(`     Time: ${interaction.interaction_timestamp}`);
          if (interaction.content_summary) {
            console.log(`     Summary: ${interaction.content_summary}`);
          }
          console.log('');
        });
      } else {
        console.log('     No interactions recorded');
      }
    }
  }

  // Show raw database records for debugging
  console.log('\n🗄️  RAW DATABASE RECORDS:');
  console.log('==========================');
  const { getSupabaseClient } = require('../lib/database/supabase-client');
  const client = getSupabaseClient();
  
  // Show relationship context records
  const { data: contextRecords } = await client.client
    .from('analysis_results')
    .select('*')
    .eq('status', 'relationship_context')
    .order('created_at', { ascending: false });
    
  console.log(`Relationship Context Records: ${contextRecords?.length || 0}`);
  if (contextRecords?.length) {
    contextRecords.slice(0, 3).forEach((record, index) => {
      console.log(`\n${index + 1}. ID: ${record.id}`);
      console.log(`   Created: ${record.created_at}`);
      console.log(`   Status: ${record.status}`);
      console.log(`   Total Contacts: ${record.total_contacts}`);
      console.log(`   High Priority: ${record.high_priority_count}`);
      if (record.top_priorities?.length) {
        record.top_priorities.forEach(contact => {
          console.log(`   Contact: ${contact.name} (${contact.email}) - Score: ${contact.score}`);
          console.log(`     Relationship: ${contact.relationship_strength}`);
          console.log(`     Context: ${contact.business_context}`);
          console.log(`     Style: ${contact.communication_style}`);
        });
      }
    });
  }

  // Show interaction history records
  const { data: interactionRecords } = await client.client
    .from('analysis_results')
    .select('*')
    .eq('status', 'interaction_history')
    .order('created_at', { ascending: false });
    
  console.log(`\nInteraction History Records: ${interactionRecords?.length || 0}`);
  if (interactionRecords?.length) {
    interactionRecords.slice(0, 5).forEach((record, index) => {
      console.log(`\n${index + 1}. ID: ${record.id}`);
      console.log(`   Created: ${record.created_at}`);
      console.log(`   Status: ${record.status}`);
      if (record.top_priorities?.length) {
        record.top_priorities.forEach(interaction => {
          console.log(`   Contact: ${interaction.email}`);
          console.log(`   Type: ${interaction.interaction_type}`);
          console.log(`   Subject: ${interaction.subject}`);
          console.log(`   Priority: ${interaction.score}`);
        });
      }
    });
  }

  console.log('\n🎉 Relationship Graph Contents Display Complete!');
}

// Run the display
showGraphContents().catch(console.error);