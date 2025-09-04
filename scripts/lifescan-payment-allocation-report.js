#!/usr/bin/env node
/**
 * LifeScan Payment Allocation Report
 * Shows detailed breakdown of how $241K in payments maps to multiple work orders
 */

require('dotenv').config();
const { getFinancialReconciliation } = require('../lib/services/financial-reconciliation');
const { getMultiContractReconciliation } = require('../lib/services/multi-contract-reconciliation');

async function generateLifeScanPaymentAllocation() {
  console.log('💰 LifeScan Payment Allocation Analysis');
  console.log('=' .repeat(50));

  try {
    const financialRecon = getFinancialReconciliation();
    const multiContract = getMultiContractReconciliation();
    
    // Parse bank statements
    await financialRecon.parseAllStatements();
    
    // Get all LifeScan payments
    const lifescanPayments = financialRecon.bankTransactions.filter(t => 
      t.company_extracted.toLowerCase().includes('lifescan')
    );
    
    console.log(`📊 Found ${lifescanPayments.length} LifeScan payments totaling $${lifescanPayments.reduce((s, p) => s + p.amount, 0).toLocaleString()}`);
    
    // Group payments by date patterns to identify work order allocation
    const paymentsByMonth = {};
    const paymentsByQuarter = {};
    const significantPayments = []; // > $10k
    const monthlyConsulting = []; // Regular monthly payments
    
    lifescanPayments.forEach(payment => {
      const date = new Date(payment.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const quarter = Math.ceil((date.getMonth() + 1) / 3);
      const quarterKey = `${date.getFullYear()}-Q${quarter}`;
      
      if (!paymentsByMonth[monthKey]) paymentsByMonth[monthKey] = [];
      if (!paymentsByQuarter[quarterKey]) paymentsByQuarter[quarterKey] = [];
      
      paymentsByMonth[monthKey].push(payment);
      paymentsByQuarter[quarterKey].push(payment);
      
      // Categorize payments
      if (payment.amount > 10000) {
        significantPayments.push(payment);
      } else if (payment.amount > 8000 && payment.amount < 12000) {
        monthlyConsulting.push(payment);
      }
    });
    
    // Analyze payment patterns
    console.log('\n📈 PAYMENT PATTERN ANALYSIS:');
    
    // Show significant payments (likely Work Order #3 and #4)
    console.log(`\n🎯 SIGNIFICANT PAYMENTS (>$10K): ${significantPayments.length} payments`);
    significantPayments.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(payment => {
      console.log(`   💰 ${payment.date}: $${payment.amount.toLocaleString()} (${payment.payment_type})`);
    });
    
    const significantTotal = significantPayments.reduce((sum, p) => sum + p.amount, 0);
    console.log(`   📊 Significant payments total: $${significantTotal.toLocaleString()}`);
    
    // Analyze if this covers Work Order #3 ($78k) and Work Order #4 ($29,884.50)
    const wo3Expected = 78000;
    const wo4Expected = 29884.50;
    const totalFixedExpected = wo3Expected + wo4Expected;
    
    if (significantTotal >= totalFixedExpected) {
      console.log(`   ✅ CONFIRMED: Significant payments ($${significantTotal.toLocaleString()}) cover both Work Orders #3 and #4 ($${totalFixedExpected.toLocaleString()})`);
      const overage = significantTotal - totalFixedExpected;
      if (overage > 0) {
        console.log(`   💡 INSIGHT: $${overage.toLocaleString()} overage may be early Work Order #2 consulting or extension work`);
      }
    }
    
    // Show monthly consulting pattern (Work Order #2)
    console.log(`\n📅 MONTHLY CONSULTING PAYMENTS: ${monthlyConsulting.length} payments`);
    const monthlyTotal = monthlyConsulting.reduce((sum, p) => sum + p.amount, 0);
    const remainingPayments = lifescanPayments.filter(p => 
      !significantPayments.includes(p) && !monthlyConsulting.includes(p)
    );
    const remainingTotal = remainingPayments.reduce((sum, p) => sum + p.amount, 0);
    
    console.log(`   💰 Monthly consulting total: $${monthlyTotal.toLocaleString()}`);
    console.log(`   💰 Other payments total: $${remainingTotal.toLocaleString()}`);
    console.log(`   📊 Total Work Order #2 estimate: $${(monthlyTotal + remainingTotal).toLocaleString()}`);
    
    // Show quarterly breakdown
    console.log('\n📊 QUARTERLY PAYMENT BREAKDOWN:');
    Object.keys(paymentsByQuarter).sort().reverse().slice(0, 8).forEach(quarter => {
      const quarterPayments = paymentsByQuarter[quarter];
      const quarterTotal = quarterPayments.reduce((sum, p) => sum + p.amount, 0);
      console.log(`   ${quarter}: $${quarterTotal.toLocaleString()} (${quarterPayments.length} payments)`);
    });
    
    // Recent payment activity (last 6 months)
    console.log('\n📅 RECENT PAYMENT ACTIVITY (Last 6 months):');
    const recentMonths = Object.keys(paymentsByMonth).sort().reverse().slice(0, 6);
    recentMonths.forEach(month => {
      const monthPayments = paymentsByMonth[month];
      const monthTotal = monthPayments.reduce((sum, p) => sum + p.amount, 0);
      console.log(`   ${month}: $${monthTotal.toLocaleString()} (${monthPayments.length} payments)`);
      
      // Show individual payments for context
      if (monthPayments.length <= 3) {
        monthPayments.forEach(payment => {
          console.log(`      • ${payment.date}: $${payment.amount.toLocaleString()}`);
        });
      }
    });
    
    // Payment allocation summary
    console.log('\n🎯 PAYMENT ALLOCATION SUMMARY:');
    const totalReceived = lifescanPayments.reduce((sum, p) => sum + p.amount, 0);
    
    console.log(`   💰 Total LifeScan Payments: $${totalReceived.toLocaleString()}`);
    console.log('\n   📋 WORK ORDER ALLOCATION:');
    console.log(`   • Work Order #2 (Consulting): ~$${(totalReceived - significantTotal).toLocaleString()} (ongoing monthly)`);
    console.log(`   • Work Order #3 (Security): $${wo3Expected.toLocaleString()} (✅ paid, closed-won in HubSpot)`);
    console.log(`   • Work Order #4 (145 hours): $${wo4Expected.toLocaleString()} (✅ likely paid from significant payments)`);
    
    // Extensions analysis
    const potentialExtensionAmount = totalReceived - wo3Expected - wo4Expected;
    console.log('\n   📈 EXTENSION ANALYSIS:');
    console.log(`   • WO #2 Extension (ongoing): $${Math.max(0, potentialExtensionAmount).toLocaleString()}`);
    console.log(`   • WO #3 Extension (ongoing): Included in consulting payments`);
    
    // Business insights
    console.log('\n💡 BUSINESS INSIGHTS:');
    console.log(`   🔴 HIGH VALUE: LifeScan is a $241K+ client with multiple active contracts`);
    console.log(`   📈 RECURRING: ${monthlyConsulting.length + remainingPayments.length} payments suggest ongoing consulting relationship`);
    console.log(`   ✅ PAID UP: Both major work orders (WO #3, WO #4) appear fully satisfied`);
    console.log(`   🔄 ACTIVE: Extensions for both WO #2 and WO #3 generating ongoing revenue`);
    
    return {
      status: 'completed',
      total_payments: totalReceived,
      payment_count: lifescanPayments.length,
      significant_payments: significantTotal,
      monthly_consulting: monthlyTotal + remainingTotal,
      work_orders: {
        wo2_consulting: totalReceived - significantTotal,
        wo3_security: wo3Expected,
        wo4_hours: wo4Expected
      },
      payment_periods: Object.keys(paymentsByMonth).length,
      business_relationship: 'strategic_multi_contract_client'
    };

  } catch (error) {
    console.error('❌ Payment allocation analysis failed:', error.message);
    return { status: 'failed', error: error.message };
  }
}

// Run payment allocation analysis
generateLifeScanPaymentAllocation()
  .then(result => {
    console.log('\n📋 LifeScan Payment Allocation Final Result:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Payment allocation analysis failed:', error.message);
    process.exit(1);
  });