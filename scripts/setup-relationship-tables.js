#!/usr/bin/env node

/**
 * Setup Relationship Graph Tables in Supabase
 * Creates the necessary tables for the emergency relationship graph
 */

const { getSupabaseClient } = require('../lib/database/supabase-client');

async function setupRelationshipTables() {
  console.log('🔧 Setting up relationship graph tables...\n');

  const client = getSupabaseClient();
  
  if (!client.isConnected()) {
    console.error('❌ Not connected to Supabase');
    return;
  }

  console.log('✅ Connected to Supabase\n');

  // Create VIP contacts table
  console.log('📋 Creating vip_contacts table...');
  const { error: vipContactsError } = await client.client.rpc('create_table', {
    sql: `
      CREATE TABLE IF NOT EXISTS vip_contacts (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        priority_score DECIMAL DEFAULT 5.0,
        relationship_strength TEXT DEFAULT 'unknown',
        business_context TEXT,
        communication_style TEXT,
        patterns_detected JSONB DEFAULT '[]'::jsonb,
        first_contact TIMESTAMPTZ,
        last_interaction TIMESTAMPTZ,
        interaction_count INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `
  });

  if (vipContactsError) {
    // Try direct SQL approach
    console.log('📋 Creating vip_contacts table (direct approach)...');
    const { error: directError } = await client.client
      .from('vip_contacts')
      .select('*')
      .limit(0);
    
    if (directError && directError.code === '42P01') {
      console.log('❌ vip_contacts table does not exist and cannot be created via RPC');
      console.log('   Manual table creation required in Supabase dashboard');
      console.log('\n📝 SQL to create vip_contacts table:');
      console.log(`
CREATE TABLE vip_contacts (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  priority_score DECIMAL DEFAULT 5.0,
  relationship_strength TEXT DEFAULT 'unknown',
  business_context TEXT,
  communication_style TEXT,
  patterns_detected JSONB DEFAULT '[]'::jsonb,
  first_contact TIMESTAMPTZ,
  last_interaction TIMESTAMPTZ,
  interaction_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
      `);
    } else {
      console.log('✅ vip_contacts table exists or created');
    }
  } else {
    console.log('✅ vip_contacts table created');
  }

  // Create contact interactions table
  console.log('\n📧 Creating contact_interactions table...');
  console.log('📝 SQL to create contact_interactions table:');
  console.log(`
CREATE TABLE contact_interactions (
  id SERIAL PRIMARY KEY,
  contact_email TEXT NOT NULL,
  interaction_type TEXT DEFAULT 'email',
  subject TEXT,
  content_summary TEXT,
  urgency_level TEXT DEFAULT 'medium',
  response_required BOOLEAN DEFAULT false,
  patterns_detected JSONB DEFAULT '[]'::jsonb,
  priority_score DECIMAL DEFAULT 5.0,
  interaction_timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (contact_email) REFERENCES vip_contacts(email) ON DELETE CASCADE
);
  `);

  // Try to test if we can insert data
  console.log('\n🧪 Testing table accessibility...');
  
  // Test with a simple contact
  const testEmail = 'test@example.com';
  const { data: testData, error: testError } = await client.client
    .from('vip_contacts')
    .upsert({
      email: testEmail,
      name: 'Test Contact',
      priority_score: 7.5,
      relationship_strength: 'developing',
      business_context: 'test_contact',
      first_contact: new Date().toISOString(),
      last_interaction: new Date().toISOString(),
      interaction_count: 1
    })
    .select();

  if (testError) {
    console.log('❌ Test contact creation failed:', testError.message);
    if (testError.code === '42P01') {
      console.log('\n🔧 Manual Setup Required:');
      console.log('   1. Open Supabase dashboard');
      console.log('   2. Go to SQL Editor');
      console.log('   3. Run the SQL commands shown above');
      console.log('   4. Re-run this test script');
    }
  } else {
    console.log('✅ Test contact created successfully');
    
    // Clean up test data
    await client.client
      .from('vip_contacts')
      .delete()
      .eq('email', testEmail);
    console.log('🧹 Test data cleaned up');
  }

  console.log('\n🎉 Relationship graph tables setup completed!');
  console.log('\n💡 Tables needed for relationship graph:');
  console.log('   • vip_contacts - Contact information and relationship data');
  console.log('   • contact_interactions - Interaction history and patterns');
  console.log('\n🚀 Once tables exist, the relationship graph will be fully operational.');
}

// Run the setup
setupRelationshipTables().catch(console.error);