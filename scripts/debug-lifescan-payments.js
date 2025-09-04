#!/usr/bin/env node
/**
 * Debug LifeScan Payments - Find Missing Transactions
 * Investigates why we're only seeing $10K instead of expected $241K+
 */

require('dotenv').config();
const { getFinancialReconciliation } = require('../lib/services/financial-reconciliation');

async function debugLifeScanPayments() {
  console.log('🔍 Debug LifeScan Payment Detection');
  console.log('=' .repeat(40));

  try {
    const financialRecon = getFinancialReconciliation();
    
    // Parse bank statements
    await financialRecon.parseAllStatements();
    
    console.log(`📊 Total transactions parsed: ${financialRecon.bankTransactions.length}`);
    
    // Show all transactions to find LifeScan variations
    console.log('\n🔍 SEARCHING FOR LIFESCAN PAYMENT VARIATIONS:');
    
    const lifescanVariations = [
      'lifescan', 'lifesca', 'life scan', 'LIFESCAN', 'LIFESCA'
    ];
    
    const possibleLifeScanPayments = [];
    
    financialRecon.bankTransactions.forEach(transaction => {
      const description = transaction.description.toLowerCase();
      const company = transaction.company_extracted.toLowerCase();
      
      // Check for any LifeScan variations
      for (const variation of lifescanVariations) {
        if (description.includes(variation) || company.includes(variation)) {
          possibleLifeScanPayments.push(transaction);
          break;
        }
      }
    });
    
    console.log(`📄 Found ${possibleLifeScanPayments.length} potential LifeScan payments:`);
    
    let totalFound = 0;
    possibleLifeScanPayments.forEach(payment => {
      console.log(`   💰 ${payment.date}: $${payment.amount.toLocaleString()} (${payment.payment_type})`);
      console.log(`      Company: "${payment.company_extracted}"`);
      console.log(`      Description: "${payment.description.substring(0, 100)}..."`);
      console.log('');
      totalFound += payment.amount;
    });
    
    console.log(`💰 Total LifeScan payments found: $${totalFound.toLocaleString()}`);
    
    // If still low, check for large payments that might be LifeScan without clear naming
    console.log('\n🎯 LARGE PAYMENTS (>$50K) THAT MIGHT BE LIFESCAN:');
    const largePayments = financialRecon.bankTransactions.filter(t => t.amount > 50000);
    
    largePayments.forEach(payment => {
      console.log(`   💰 ${payment.date}: $${payment.amount.toLocaleString()} (${payment.payment_type})`);
      console.log(`      Company: "${payment.company_extracted}"`);
      console.log(`      Description: "${payment.description.substring(0, 150)}..."`);
      console.log('');
    });
    
    // Check specific dates mentioned (end of May, June 30)
    console.log('\n📅 PAYMENTS AROUND MAY-JUNE 2025 (Expected LifeScan timing):');
    const mayJunePayments = financialRecon.bankTransactions.filter(t => {
      const date = t.date;
      return date.includes('2025-05') || date.includes('2025-06') || date.includes('2025-07');
    });
    
    mayJunePayments.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(payment => {
      if (payment.amount > 5000) { // Focus on significant payments
        console.log(`   💰 ${payment.date}: $${payment.amount.toLocaleString()} (${payment.payment_type})`);
        console.log(`      Company: "${payment.company_extracted}"`);
        console.log(`      Description: "${payment.description.substring(0, 100)}..."`);
        console.log('');
      }
    });
    
    // Show statistics
    console.log('\n📊 PAYMENT STATISTICS:');
    console.log(`   Total transactions: ${financialRecon.bankTransactions.length}`);
    console.log(`   Transactions > $10K: ${financialRecon.bankTransactions.filter(t => t.amount > 10000).length}`);
    console.log(`   Transactions > $50K: ${financialRecon.bankTransactions.filter(t => t.amount > 50000).length}`);
    console.log(`   May-July 2025 payments: ${mayJunePayments.length}`);
    
    return {
      status: 'completed',
      total_transactions: financialRecon.bankTransactions.length,
      lifescan_found: possibleLifeScanPayments.length,
      lifescan_total: totalFound,
      large_payments: largePayments.length,
      may_july_payments: mayJunePayments.length
    };
    
  } catch (error) {
    console.error('❌ Debug analysis failed:', error.message);
    return { status: 'failed', error: error.message };
  }
}

// Run debug analysis
debugLifeScanPayments()
  .then(result => {
    console.log('\n📋 Debug Analysis Result:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Debug analysis failed:', error.message);
    process.exit(1);
  });