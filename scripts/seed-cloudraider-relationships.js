#!/usr/bin/env node

/**
 * Seed CloudRaider Company Relationships
 * Add company-level relationship modeling to the graph
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function seedCloudRaiderRelationships() {
  console.log('☁️  Seeding CloudRaider Company Relationships...\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected');
    return;
  }

  // Seed CloudRaider team members (example data based on what we found)
  const cloudRaiderTeam = [
    {
      email: 'dawn.montemayor@cloudraider.com',
      name: 'Dawn Montemayor',
      priority_score: 8.0,
      relationship_strength: 'strong',
      business_context: 'cloudraider_team_lead',
      communication_style: 'leadership_strategic',
      patterns_detected: ['leadership', 'strategic_planning', 'team_coordination'],
      company_context: {
        name: 'CloudRaider',
        relationship_type: 'internal_team',
        role: 'team_lead',
        department: 'operations'
      }
    },
    {
      email: 'david.bell@cloudraider.com',
      name: 'David Bell',
      priority_score: 7.5,
      relationship_strength: 'strong',
      business_context: 'cloudraider_technical_lead',
      communication_style: 'technical_detailed',
      patterns_detected: ['technical_lead', 'architecture_decisions', 'code_review'],
      company_context: {
        name: 'CloudRaider',
        relationship_type: 'internal_team',
        role: 'technical_lead',
        department: 'engineering'
      }
    },
    {
      email: 'eric.fields@cloudraider.com',
      name: 'Eric Fields',
      priority_score: 7.0,
      relationship_strength: 'developing',
      business_context: 'cloudraider_engineer',
      communication_style: 'technical_collaborative',
      patterns_detected: ['engineering', 'implementation', 'testing'],
      company_context: {
        name: 'CloudRaider',
        relationship_type: 'internal_team',
        role: 'engineer',
        department: 'engineering'
      }
    }
  ];

  console.log('👥 Adding CloudRaider Team Members to Relationship Graph:');
  console.log('=========================================================');

  for (const member of cloudRaiderTeam) {
    console.log(`\n📝 Adding ${member.name} (${member.email})...`);
    
    // Store the team member context
    const result = await graph.storeContactContext(member.email, {
      name: member.name,
      priority_score: member.priority_score,
      relationship_strength: member.relationship_strength,
      business_context: member.business_context,
      communication_style: member.communication_style,
      patterns_detected: member.patterns_detected
    });

    if (result.stored) {
      console.log(`   ✅ ${member.name} added to relationship graph`);
      console.log(`   📊 Priority: ${member.priority_score}/10`);
      console.log(`   🏢 Role: ${member.company_context.role} in ${member.company_context.department}`);
    } else {
      console.log(`   ❌ Failed to add ${member.name}: ${result.error}`);
    }

    // Add initial interaction for each team member
    await graph.storeInteraction(member.email, {
      type: 'team_introduction',
      subject: `Initial CloudRaider team member profile`,
      summary: `Added ${member.name} as ${member.company_context.role} to relationship tracking`,
      urgency: 'medium',
      response_required: false,
      patterns: ['cloudraider_internal', 'team_setup'],
      priority_score: member.priority_score,
      timestamp: new Date().toISOString()
    });
  }

  // Add client relationships (example based on existing data)
  const clientRelationships = [
    {
      email: 'fernando.reiser@lifescan.com',
      cloudraider_context: {
        relationship_type: 'client_executive',
        engagement: 'lifescan_security_project',
        project_status: 'active',
        primary_contact: 'dawn.montemayor@cloudraider.com',
        technical_contact: 'david.bell@cloudraider.com'
      }
    },
    {
      email: 'nathan.sportsman@praetorian.com',
      cloudraider_context: {
        relationship_type: 'partner_technical',
        engagement: 'security_collaboration',
        project_status: 'ongoing',
        primary_contact: 'david.bell@cloudraider.com',
        technical_contact: 'eric.fields@cloudraider.com'
      }
    }
  ];

  console.log('\n🔗 Adding Client-CloudRaider Relationship Context:');
  console.log('==================================================');

  for (const client of clientRelationships) {
    console.log(`\n📝 Updating relationship context for ${client.email}...`);
    
    // Add CloudRaider engagement context
    await graph.storeInteraction(client.email, {
      type: 'cloudraider_engagement',
      subject: `CloudRaider ${client.cloudraider_context.engagement} relationship`,
      summary: `${client.cloudraider_context.relationship_type} engagement with CloudRaider team`,
      urgency: 'medium',
      response_required: false,
      patterns: ['cloudraider_client', 'engagement_active', client.cloudraider_context.project_status],
      priority_score: 8.0,
      timestamp: new Date().toISOString()
    });

    console.log(`   ✅ Added CloudRaider engagement context`);
    console.log(`   🏢 Relationship: ${client.cloudraider_context.relationship_type}`);
    console.log(`   📋 Project: ${client.cloudraider_context.engagement}`);
    console.log(`   👤 Primary Contact: ${client.cloudraider_context.primary_contact}`);
  }

  // Show updated company relationship overview
  console.log('\n📊 UPDATED COMPANY RELATIONSHIP OVERVIEW:');
  console.log('=========================================');
  
  const allContacts = await graph.getAllVIPContacts();
  const companyGroups = new Map();
  
  if (allContacts.contacts?.length) {
    allContacts.contacts.forEach(contact => {
      const domain = contact.email.split('@')[1];
      const company = domain === 'cloudraider.com' ? '☁️  CloudRaider (Internal)' :
                     domain === 'lifescan.com' ? '🏥 LifeScan (Client)' :
                     domain === 'praetorian.com' ? '🔒 Praetorian (Partner)' :
                     `🏢 ${domain}`;
      
      if (!companyGroups.has(company)) {
        companyGroups.set(company, []);
      }
      companyGroups.get(company).push(contact);
    });

    companyGroups.forEach((contacts, company) => {
      console.log(`\n${company}:`);
      contacts.forEach(contact => {
        console.log(`   👤 ${contact.name} (${contact.priority_score}/10 priority)`);
        console.log(`      Context: ${contact.business_context}`);
        console.log(`      Relationship: ${contact.relationship_strength}`);
      });
    });
  }

  const stats = await graph.getRelationshipStats();
  console.log(`\n📈 Updated Statistics:`);
  console.log(`   Total Contacts: ${stats.stats?.total_contacts || 0}`);
  console.log(`   High Priority: ${stats.stats?.high_priority_contacts || 0}`);
  console.log(`   Average Priority: ${stats.stats?.avg_priority || 0}/10`);
  console.log(`   Total Interactions: ${stats.stats?.total_interactions || 0}`);

  console.log('\n🎉 CloudRaider company relationships seeded successfully!');
  console.log('💡 The relationship graph now includes:');
  console.log('   • CloudRaider internal team structure');
  console.log('   • Client-CloudRaider engagement contexts');
  console.log('   • Partner relationship mapping'); 
  console.log('   • Company-level relationship analytics');
}

// Run the seeding
seedCloudRaiderRelationships().catch(console.error);