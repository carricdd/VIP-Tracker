/**
 * Test Supabase Direct Client Implementation
 */

require('dotenv').config();
const { getSupabaseClient } = require('../lib/database/supabase-client');

async function testSupabaseClient() {
  console.log('🧪 Testing Supabase Direct Client Implementation\n');
  
  const client = getSupabaseClient();
  
  // Test 1: Connection status
  console.log('1️⃣ Testing connection status...');
  console.log(`   Connected: ${client.isConnected()}`);
  
  // Test 2: Test database connection
  console.log('\n2️⃣ Testing database connection...');
  const connectionTest = await client.testConnection();
  console.log('   Connection result:', connectionTest);
  
  // Test 3: Ensure analysis table exists
  console.log('\n3️⃣ Ensuring analysis_results table...');
  const tableResult = await client.ensureAnalysisTable();
  console.log('   Table result:', tableResult);
  
  // Test 4: Store sample analysis
  console.log('\n4️⃣ Testing analysis storage...');
  const sampleAnalysis = {
    priority: {
      calculated_priority: 8.5,
      reasoning: 'VIP client with urgent matter'
    },
    patterns: {
      patterns_detected: ['urgency_indicator', 'vip_communication']
    },
    relationship: {
      relationship_strength: 'strong',
      communication_style: 'business_urgent'
    },
    context: {
      business_situation: 'active_project'
    },
    actions: {
      immediate_actions: ['respond_within_hour', 'escalate_if_needed']
    }
  };
  
  const storageResult = await client.storeAnalysis('test@example.com', sampleAnalysis);
  console.log('   Storage result:', storageResult);
  
  // Test 5: Get recent analysis
  console.log('\n5️⃣ Testing data retrieval...');
  const recentAnalysis = await client.getRecentAnalysis(5);
  console.log('   Recent analysis count:', recentAnalysis.results?.length || 0);
  
  // Test 6: Get analytics summary
  console.log('\n6️⃣ Testing analytics summary...');
  const summary = await client.getAnalyticsSummary();
  console.log('   Analytics summary:', summary);
  
  // Test 7: Get database stats
  console.log('\n7️⃣ Testing database stats...');
  const stats = await client.getDatabaseStats();
  console.log('   Database stats:', stats);
  
  console.log('\n✅ Supabase client testing complete!');
}

// Run tests
testSupabaseClient().catch(error => {
  console.error('❌ Test failed:', error);
});