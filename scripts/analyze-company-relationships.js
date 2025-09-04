#!/usr/bin/env node

/**
 * Analyze Company Relationships and CloudRaider Connections
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function analyzeCompanyRelationships() {
  console.log('🏢 Analyzing Company Relationships and CloudRaider Connections...\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected');
    return;
  }

  // Get all VIP contacts first
  const contactsResult = await graph.getAllVIPContacts();
  if (!contactsResult.contacts?.length) {
    console.log('❌ No VIP contacts found in graph');
    return;
  }

  console.log('👥 CURRENT VIP CONTACTS BY COMPANY:');
  console.log('===================================');
  
  // Extract company information from email domains and contact data
  const companyMap = new Map();
  
  contactsResult.contacts.forEach(contact => {
    // Extract domain from email
    const emailDomain = contact.email.split('@')[1];
    let companyName = emailDomain;
    
    // Map known domains to company names
    const domainToCompany = {
      'lifescan.com': 'LifeScan (Johnson & Johnson)',
      'praetorian.com': 'Praetorian Security',
      'cloudraider.com': 'CloudRaider',
      'gmail.com': 'Personal/Gmail',
      'outlook.com': 'Personal/Outlook'
    };
    
    if (domainToCompany[emailDomain]) {
      companyName = domainToCompany[emailDomain];
    }
    
    if (!companyMap.has(companyName)) {
      companyMap.set(companyName, []);
    }
    companyMap.get(companyName).push(contact);
  });

  // Display contacts grouped by company
  companyMap.forEach((contacts, company) => {
    console.log(`\n🏢 ${company}:`);
    contacts.forEach(contact => {
      console.log(`   👤 ${contact.name} <${contact.email}>`);
      console.log(`      Priority: ${contact.priority_score}/10`);
      console.log(`      Relationship: ${contact.relationship_strength}`);
      console.log(`      Business Context: ${contact.business_context}`);
      console.log(`      Communication Style: ${contact.communication_style}`);
    });
  });

  // Look for CloudRaider-specific connections
  console.log('\n☁️  CLOUDRAIDER CONNECTIONS:');
  console.log('============================');
  
  let cloudRaiderConnections = [];
  
  // Check email domains
  contactsResult.contacts.forEach(contact => {
    if (contact.email.includes('cloudraider')) {
      cloudRaiderConnections.push({
        type: 'direct_employee',
        contact: contact,
        connection: 'Email domain matches CloudRaider'
      });
    }
  });

  // Check business contexts for CloudRaider mentions
  contactsResult.contacts.forEach(contact => {
    if (contact.business_context?.toLowerCase().includes('cloudraider') ||
        contact.patterns_detected?.some(p => p.toLowerCase().includes('cloudraider'))) {
      cloudRaiderConnections.push({
        type: 'business_context',
        contact: contact,
        connection: 'Business context mentions CloudRaider'
      });
    }
  });

  if (cloudRaiderConnections.length > 0) {
    cloudRaiderConnections.forEach(connection => {
      console.log(`\n🔗 ${connection.type.toUpperCase()}:`);
      console.log(`   👤 ${connection.contact.name} <${connection.contact.email}>`);
      console.log(`   📝 ${connection.connection}`);
      console.log(`   🎯 Priority: ${connection.contact.priority_score}/10`);
    });
  } else {
    console.log('   ❌ No direct CloudRaider connections found in current data');
    console.log('   💡 This could mean:');
    console.log('      • CloudRaider contacts haven\'t been analyzed yet');
    console.log('      • They\'re stored under different business contexts');
    console.log('      • The email analysis hasn\'t captured CloudRaider relationships');
  }

  // Search for potential CloudRaider patterns
  console.log('\n🔍 SEARCHING FOR CLOUDRAIDER PATTERNS:');
  console.log('=====================================');
  
  // Check raw database for CloudRaider mentions
  const { getSupabaseClient } = require('../lib/database/supabase-client');
  const client = getSupabaseClient();
  
  const { data: allRecords } = await client.client
    .from('analysis_results')
    .select('*')
    .order('created_at', { ascending: false });

  let cloudRaiderMentions = [];
  
  if (allRecords?.length) {
    allRecords.forEach(record => {
      const recordText = JSON.stringify(record).toLowerCase();
      if (recordText.includes('cloudraider')) {
        cloudRaiderMentions.push(record);
      }
    });
  }

  if (cloudRaiderMentions.length > 0) {
    console.log(`✅ Found ${cloudRaiderMentions.length} records mentioning CloudRaider:`);
    cloudRaiderMentions.forEach((record, index) => {
      console.log(`\n${index + 1}. Record ID: ${record.id}`);
      console.log(`   Status: ${record.status}`);
      console.log(`   Created: ${record.created_at}`);
      if (record.top_priorities?.length) {
        record.top_priorities.forEach(item => {
          console.log(`   Contact: ${item.name || item.email}`);
          console.log(`   Context: ${item.business_context}`);
        });
      }
    });
  } else {
    console.log('❌ No CloudRaider mentions found in database records');
  }

  // Suggest expanding the graph
  console.log('\n💡 RECOMMENDATIONS FOR CLOUDRAIDER RELATIONSHIP MAPPING:');
  console.log('========================================================');
  console.log('1. 📧 Analyze emails from/to @cloudraider.com addresses');
  console.log('2. 🏢 Add CloudRaider employees as VIP contacts with company context');
  console.log('3. 📋 Include project/client relationship context in business_context');
  console.log('4. 🔗 Tag interactions with CloudRaider-related patterns');
  console.log('5. 📊 Create company-level relationship scoring');

  // Show what a CloudRaider contact entry would look like
  console.log('\n📝 EXAMPLE CLOUDRAIDER CONTACT ENTRY:');
  console.log('====================================');
  console.log(`{
  "email": "example@cloudraider.com",
  "name": "Example CloudRaider Employee", 
  "priority_score": 8.5,
  "relationship_strength": "strong",
  "business_context": "cloudraider_employee",
  "communication_style": "technical_collaborative",
  "patterns_detected": [
    "cloudraider_internal",
    "project_collaboration", 
    "technical_discussion"
  ],
  "company_context": {
    "name": "CloudRaider",
    "relationship_type": "employer",
    "role": "internal_team_member"
  }
}`);

  console.log('\n🎯 CURRENT COMPANY RELATIONSHIP STATUS:');
  console.log('======================================');
  console.log(`• Total companies represented: ${companyMap.size}`);
  console.log(`• CloudRaider direct connections: ${cloudRaiderConnections.length}`);
  console.log(`• Database mentions of CloudRaider: ${cloudRaiderMentions.length}`);
  console.log(`• Relationship graph needs CloudRaider contact seeding`);
}

// Run the analysis
analyzeCompanyRelationships().catch(console.error);