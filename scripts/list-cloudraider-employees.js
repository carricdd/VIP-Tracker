#!/usr/bin/env node

/**
 * List CloudRaider Employees from Relationship Graph
 */

const { getRelationshipGraph } = require('../lib/database/relationship-graph');

async function listCloudRaiderEmployees() {
  console.log('☁️  CloudRaider Employee Directory\n');

  const graph = getRelationshipGraph();
  
  if (!graph.isConnected()) {
    console.error('❌ Relationship graph not connected');
    return;
  }

  // Get all VIP contacts
  const contactsResult = await graph.getAllVIPContacts();
  if (!contactsResult.contacts?.length) {
    console.log('❌ No contacts found in relationship graph');
    return;
  }

  // Filter CloudRaider employees
  const cloudRaiderEmployees = contactsResult.contacts.filter(contact => 
    contact.email.includes('@cloudraider.com') || 
    contact.business_context?.includes('cloudraider')
  );

  if (cloudRaiderEmployees.length === 0) {
    console.log('❌ No CloudRaider employees found in relationship graph');
    return;
  }

  console.log(`👥 Found ${cloudRaiderEmployees.length} CloudRaider Employees:`);
  console.log('='.repeat(50));

  // Sort by priority score (highest first)
  cloudRaiderEmployees
    .sort((a, b) => b.priority_score - a.priority_score)
    .forEach((employee, index) => {
      console.log(`\n${index + 1}. ${employee.name}`);
      console.log(`   📧 Email: ${employee.email}`);
      console.log(`   🎯 Priority Score: ${employee.priority_score}/10`);
      console.log(`   🤝 Relationship: ${employee.relationship_strength}`);
      console.log(`   💼 Role/Context: ${employee.business_context}`);
      console.log(`   💬 Communication Style: ${employee.communication_style}`);
      
      if (employee.patterns_detected?.length > 0) {
        console.log(`   🔍 Patterns: ${employee.patterns_detected.join(', ')}`);
      }
      
      console.log(`   🕒 Last Interaction: ${employee.last_interaction}`);
      console.log(`   📅 Added to Graph: ${employee.created_at}`);
    });

  // Show CloudRaider team statistics
  console.log(`\n📊 CloudRaider Team Statistics:`);
  console.log('='.repeat(30));
  console.log(`Total Team Members: ${cloudRaiderEmployees.length}`);
  
  const avgPriority = cloudRaiderEmployees.reduce((sum, emp) => sum + emp.priority_score, 0) / cloudRaiderEmployees.length;
  console.log(`Average Priority: ${avgPriority.toFixed(1)}/10`);
  
  const highPriority = cloudRaiderEmployees.filter(emp => emp.priority_score >= 8.0).length;
  console.log(`High Priority Members: ${highPriority}`);
  
  // Group by role/department
  const roleGroups = {};
  cloudRaiderEmployees.forEach(employee => {
    const role = employee.business_context || 'unspecified';
    if (!roleGroups[role]) {
      roleGroups[role] = [];
    }
    roleGroups[role].push(employee);
  });

  console.log(`\n🏢 Team Structure by Role:`);
  console.log('='.repeat(25));
  Object.entries(roleGroups).forEach(([role, members]) => {
    console.log(`\n${role.replace('cloudraider_', '').toUpperCase()}:`);
    members.forEach(member => {
      console.log(`  • ${member.name} (${member.priority_score}/10)`);
    });
  });

  // Get interaction counts for each employee
  console.log(`\n📧 Recent Interaction Activity:`);
  console.log('='.repeat(30));
  
  for (const employee of cloudRaiderEmployees) {
    const interactions = await graph.getInteractionHistory(employee.email, 5);
    console.log(`${employee.name}: ${interactions.interactions?.length || 0} interactions logged`);
  }

  console.log(`\n✅ CloudRaider employee directory complete!`);
}

// Run the employee listing
listCloudRaiderEmployees().catch(console.error);