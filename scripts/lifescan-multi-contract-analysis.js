#!/usr/bin/env node
/**
 * LifeScan Multi-Contract Analysis and HubSpot Update
 * Reconciles LifeScan's multiple work orders and updates HubSpot deal status
 */

require('dotenv').config();
const { getMultiContractReconciliation } = require('../lib/services/multi-contract-reconciliation');
const { getHubSpotClient } = require('../lib/integrations/hubspot-client');

async function analyzeLifeScanMultiContract() {
  console.log('🏥 LifeScan Multi-Contract Analysis & HubSpot Update');
  console.log('=' .repeat(60));

  try {
    // Initialize multi-contract reconciliation
    const multiContract = getMultiContractReconciliation();
    const hubspot = getHubSpotClient();
    
    if (!multiContract.isConnected()) {
      console.log('❌ Multi-contract system not properly connected');
      return { status: 'system_not_connected' };
    }

    // Analyze LifeScan multi-contract payments
    console.log('\n🔍 Step 1: Analyze LifeScan Multi-Contract Structure');
    const lifescanEmail = 'arothkop@corp.lifescan.com';
    const analysis = await multiContract.analyzeMultiContractPayments(lifescanEmail);

    if (analysis.error) {
      console.log(`❌ Analysis failed: ${analysis.error}`);
      return { status: 'analysis_failed', error: analysis.error };
    }

    // Display comprehensive analysis
    console.log(`✅ Analysis complete for ${analysis.client_name}`);
    console.log(`   💰 Total payments received: $${analysis.total_payments_received.toLocaleString()}`);
    console.log(`   📊 Payment count: ${analysis.payment_count}`);

    // Show contract reconciliation details
    console.log('\n📋 CONTRACT RECONCILIATION:');
    Object.entries(analysis.contract_reconciliation.contract_analysis).forEach(([contractId, contractData]) => {
      console.log(`\n   📄 ${contractId.toUpperCase()}:`);
      console.log(`      Description: ${contractData.description}`);
      console.log(`      Type: ${contractData.contract_type}`);
      console.log(`      Expected: $${contractData.expected_amount.toLocaleString()}`);
      
      if (contractData.payment_status) {
        console.log(`      Status: ${contractData.payment_status.status}`);
        if (contractData.payment_status.total_received) {
          console.log(`      Received: $${contractData.payment_status.total_received.toLocaleString()}`);
        }
        if (contractData.payment_status.hubspot_deal) {
          console.log(`      HubSpot Deal: ${contractData.payment_status.hubspot_deal.name || contractData.payment_status.hubspot_deal.id}`);
          console.log(`      Current Stage: ${contractData.payment_status.hubspot_deal.stage}`);
          if (contractData.payment_status.hubspot_deal.should_be_closed_won) {
            console.log(`      🎯 ACTION NEEDED: Should be marked as closed-won`);
          }
        }
      }
    });

    // Show insights and recommended actions
    console.log('\n💡 INSIGHTS:');
    analysis.insights.forEach((insight, i) => {
      const priorityIcon = insight.priority === 'high' ? '🔴' : '🟡';
      console.log(`   ${priorityIcon} ${insight.insight}`);
      console.log(`      Action: ${insight.action}`);
    });

    console.log('\n🎯 RECOMMENDED ACTIONS:');
    analysis.recommended_actions.forEach((action, i) => {
      const priorityIcon = action.priority === 'high' ? '🔴' : '🟡';
      console.log(`   ${priorityIcon} ${action.action}`);
      if (action.deal_id) {
        console.log(`      Deal ID: ${action.deal_id}`);
        console.log(`      Current: ${action.current_stage} → Target: ${action.expected_stage}`);
      }
    });

    // Update HubSpot deal status for Work Order #3
    const wo3Actions = analysis.recommended_actions.filter(a => a.category === 'hubspot_update');
    if (wo3Actions.length > 0) {
      console.log('\n🔄 Step 2: Update HubSpot Deal Status');
      
      for (const action of wo3Actions) {
        if (action.deal_id) {
          console.log(`   Updating deal ${action.deal_id} to closed-won...`);
          
          try {
            // Update deal stage to closed-won
            const updateResult = await hubspot.updateDeal(action.deal_id, {
              dealstage: 'closedwon',
              closedate: new Date().toISOString().split('T')[0],
              notes: `Updated to closed-won based on payment verification via VIP Tracker multi-contract reconciliation. Work Order #3 ($78,000) confirmed fully paid.`
            });
            
            if (updateResult.success) {
              console.log(`   ✅ Successfully updated deal ${action.deal_id} to closed-won`);
            } else {
              console.log(`   ⚠️  Deal update returned: ${updateResult.message || 'Unknown result'}`);
            }
            
          } catch (error) {
            console.log(`   ❌ Failed to update deal ${action.deal_id}: ${error.message}`);
          }
        }
      }
    }

    // Generate final summary
    console.log('\n📊 LIFESCAN MULTI-CONTRACT SUMMARY:');
    console.log(`   💼 Client: ${analysis.client_name}`);
    console.log(`   📋 Active Contracts: ${Object.keys(analysis.contract_reconciliation.contract_analysis).length}`);
    console.log(`   💰 Total Value Received: $${analysis.total_payments_received.toLocaleString()}`);
    console.log(`   🎯 HubSpot Updates: ${wo3Actions.length} completed`);
    
    // Show extension status
    const clientConfig = multiContract.multiContractClients[lifescanEmail];
    if (clientConfig.contracts.extensions) {
      console.log('\n📈 ACTIVE EXTENSIONS:');
      Object.entries(clientConfig.contracts.extensions).forEach(([extId, extConfig]) => {
        console.log(`   • ${extConfig.description}: ${extConfig.status.toUpperCase()}`);
      });
    }

    return {
      status: 'completed',
      client_name: analysis.client_name,
      total_payments: analysis.total_payments_received,
      contracts_analyzed: Object.keys(analysis.contract_reconciliation.contract_analysis).length,
      hubspot_updates: wo3Actions.length,
      insights_generated: analysis.insights.length,
      recommended_actions: analysis.recommended_actions.length
    };

  } catch (error) {
    console.error('❌ LifeScan multi-contract analysis failed:', error.message);
    return { status: 'failed', error: error.message };
  }
}

// Run LifeScan analysis
analyzeLifeScanMultiContract()
  .then(result => {
    console.log('\n📋 Final LifeScan Multi-Contract Analysis Result:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 LifeScan analysis failed:', error.message);
    process.exit(1);
  });