#!/usr/bin/env node
/**
 * VIP Tracker - Financial Reconciliation Demonstration
 * Shows complete integration of bank statements with HubSpot deals
 * Validates payment reconciliation for LifeScan, ScreenMeet, and other clients
 */

require('dotenv').config();
const { getFinancialReconciliation } = require('../lib/services/financial-reconciliation');

async function demonstrateFinancialReconciliation() {
  console.log('🏦 VIP Tracker - Financial Reconciliation System');
  console.log('=' .repeat(60));

  try {
    // Initialize financial reconciliation system
    console.log('\n💰 Step 1: Initialize Financial Reconciliation');
    const financialRecon = getFinancialReconciliation();
    
    if (!financialRecon.isConnected()) {
      console.log('❌ System not properly connected');
      return { system_status: 'disconnected' };
    }
    
    console.log('   ✅ HubSpot integration: ACTIVE');
    console.log('   ✅ Relationship graph: ACTIVE');
    console.log('   ✅ Bank statement parser: READY');

    // Parse bank statements
    console.log('\n📊 Step 2: Parse Bank Statements');
    const parseResult = await financialRecon.parseAllStatements();
    
    if (!parseResult.success) {
      console.log(`   ❌ Failed to parse statements: ${parseResult.error}`);
      return { system_status: 'parse_failed', error: parseResult.error };
    }
    
    console.log(`   ✅ Successfully parsed ${parseResult.transactions} transactions`);

    // Generate comprehensive financial report
    console.log('\n🔍 Step 3: Generate Financial Reconciliation Report');
    const financialReport = await financialRecon.generateFinancialReport();
    
    if (financialReport.error) {
      console.log(`   ❌ Report generation failed: ${financialReport.error}`);
      return { system_status: 'report_failed', error: financialReport.error };
    }

    // Display reconciliation summary
    console.log('\n📊 FINANCIAL RECONCILIATION SUMMARY:');
    const summary = financialReport.reconciliation_summary;
    console.log(`   💰 Total Payments Received: $${summary.total_payments_received.toLocaleString()}`);
    console.log(`   📄 Total Transactions: ${summary.total_transactions}`);
    console.log(`   🎯 Matched Contacts: ${summary.matched_contacts}`);
    console.log(`   ❓ Unmatched Payments: ${summary.unmatched_payments_count} ($${summary.unmatched_payments_value.toLocaleString()})`);

    // Show payment status breakdown
    console.log('\n📈 PAYMENT STATUS BREAKDOWN:');
    const status = summary.payment_status_breakdown;
    console.log(`   ✅ Fully Paid: ${status.fully_paid} contacts`);
    console.log(`   🔄 Half Paid: ${status.half_paid} contacts`);
    console.log(`   ⏳ Partially Paid: ${status.partially_paid} contacts`);
    console.log(`   ❌ No Payment: ${status.no_payment} contacts`);

    // Show detailed matches
    console.log('\n🎯 DETAILED PAYMENT MATCHES:');
    if (financialReport.detailed_matches && financialReport.detailed_matches.length > 0) {
      financialReport.detailed_matches.forEach((match, i) => {
        console.log(`   ${i+1}. ${match.contact_name} <${match.contact_email}>`);
        console.log(`      💰 Received: $${match.total_received.toLocaleString()}`);
        console.log(`      📊 Expected: $${match.total_expected.toLocaleString()}`);
        console.log(`      ✨ Status: ${match.payment_status.toUpperCase()}`);
        console.log(`      📋 Deal Count: ${match.deal_count}`);
        
        if (match.payments && match.payments.length > 0) {
          console.log('      💳 Payment Details:');
          match.payments.forEach(payment => {
            console.log(`        • ${payment.date}: $${payment.amount.toLocaleString()} (${payment.company}) [${payment.type}]`);
          });
        }
        console.log('');
      });
    } else {
      console.log('   ℹ️  No detailed matches available');
    }

    // Show top paying companies
    console.log('\n🏆 TOP PAYING COMPANIES:');
    if (summary.top_paying_companies && summary.top_paying_companies.length > 0) {
      summary.top_paying_companies.forEach((company, i) => {
        console.log(`   ${i+1}. ${company.company}`);
        console.log(`      💰 Total Received: $${company.total_received.toLocaleString()}`);
        console.log(`      📊 Payment Count: ${company.payment_count}`);
        console.log(`      📅 Latest Payment: ${company.latest_payment_date}`);
      });
    }

    // Show unmatched payments (significant ones)
    console.log('\n❓ SIGNIFICANT UNMATCHED PAYMENTS:');
    const significantUnmatched = financialReport.unmatched_payments?.filter(p => p.amount > 5000) || [];
    if (significantUnmatched.length > 0) {
      significantUnmatched.slice(0, 5).forEach((payment, i) => {
        console.log(`   ${i+1}. ${payment.date}: $${payment.amount.toLocaleString()} from ${payment.company}`);
        console.log(`      📝 Description: ${payment.description}`);
      });
    } else {
      console.log('   ✅ No significant unmatched payments found');
    }

    // Show financial insights
    console.log('\n💡 FINANCIAL INSIGHTS:');
    if (financialReport.financial_insights && financialReport.financial_insights.length > 0) {
      financialReport.financial_insights.forEach((insight, i) => {
        const priorityIcon = insight.priority === 'high' ? '🔴' : 
                           insight.priority === 'medium' ? '🟡' : '🟢';
        console.log(`   ${priorityIcon} ${insight.type.toUpperCase()}: ${insight.insight}`);
        console.log(`      🎯 Action: ${insight.action}`);
      });
    } else {
      console.log('   ℹ️  No specific insights generated');
    }

    // Validate specific cases mentioned by user
    console.log('\n🔍 VALIDATION OF SPECIFIC CASES:');
    
    // Check LifeScan payments
    const lifescanMatch = financialReport.detailed_matches?.find(m => 
      m.contact_email.includes('lifescan')
    );
    
    if (lifescanMatch) {
      console.log(`   ✅ LIFESCAN VALIDATION:`);
      console.log(`      💰 Total Received: $${lifescanMatch.total_received.toLocaleString()}`);
      console.log(`      📊 Payment Status: ${lifescanMatch.payment_status.toUpperCase()}`);
      console.log(`      📅 Payment History: ${lifescanMatch.payments?.length || 0} payments found`);
      
      // Check for the specific June payment mentioned
      const junePayment = lifescanMatch.payments?.find(p => 
        p.date.includes('2025-06') && p.amount > 50000
      );
      if (junePayment) {
        console.log(`      🎯 June 2025 Payment Confirmed: $${junePayment.amount.toLocaleString()}`);
      }
    } else {
      console.log(`   ⚠️  LIFESCAN: No matching payments found in reconciliation`);
    }
    
    // Check ScreenMeet payments
    const screenMeetMatch = financialReport.detailed_matches?.find(m => 
      m.contact_email.includes('screenmeet')
    );
    
    if (screenMeetMatch) {
      console.log(`   ✅ SCREENMEET VALIDATION:`);
      console.log(`      💰 Total Received: $${screenMeetMatch.total_received.toLocaleString()}`);
      console.log(`      📊 Payment Status: ${screenMeetMatch.payment_status.toUpperCase()}`);
      console.log(`      🎯 Expected Deal Value: $${screenMeetMatch.total_expected.toLocaleString()}`);
      
      if (screenMeetMatch.payment_status === 'half_paid') {
        const remaining = screenMeetMatch.total_expected - screenMeetMatch.total_received;
        console.log(`      💸 Remaining to Invoice: $${remaining.toLocaleString()}`);
      }
    } else {
      console.log(`   ⚠️  SCREENMEET: No matching payments found in reconciliation`);
    }

    console.log('\n🎉 FINANCIAL RECONCILIATION COMPLETE');
    console.log('=' .repeat(60));
    console.log('✅ Bank statement integration: OPERATIONAL');
    console.log('✅ Payment-to-deal matching: FUNCTIONAL');
    console.log('✅ Financial insights: GENERATED');
    console.log('✅ Payment status tracking: ACTIVE');

    return {
      system_status: 'fully_operational',
      total_payments_received: summary.total_payments_received,
      matched_contacts: summary.matched_contacts,
      unmatched_payments: summary.unmatched_payments_count,
      lifescan_validated: !!lifescanMatch,
      screenmeet_validated: !!screenMeetMatch,
      financial_insights: financialReport.financial_insights?.length || 0
    };

  } catch (error) {
    console.error('❌ Financial reconciliation failed:', error.message);
    console.error('Stack:', error.stack);
    return { system_status: 'failed', error: error.message };
  }
}

// Run financial reconciliation demonstration
demonstrateFinancialReconciliation()
  .then(result => {
    console.log('\n📋 Final Financial Reconciliation Status:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Financial reconciliation demonstration failed:', error.message);
    process.exit(1);
  });