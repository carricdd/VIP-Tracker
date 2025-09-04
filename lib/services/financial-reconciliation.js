/**
 * VIP Tracker - Financial Reconciliation System
 * Integrates bank statements with HubSpot deals for complete financial visibility
 * Tracks actual payments against expected revenue and deal milestones
 */

const fs = require('fs').promises;
const path = require('path');
const csv = require('csv-parser');
const { createReadStream } = require('fs');
const { getHubSpotClient } = require('../integrations/hubspot-client');
const { getRelationshipGraph } = require('../database/relationship-graph');
const { getApplicationState } = require('../database/application-state');

class FinancialReconciliation {
  constructor() {
    this.hubspot = getHubSpotClient();
    this.graph = getRelationshipGraph();
    this.appState = getApplicationState();
    
    this.statementsPath = '/Users/carric/Projects/VIP-Tracker/Statements';
    this.bankTransactions = [];
    this.reconciliationData = {
      total_payments_received: 0,
      unmatched_payments: [],
      matched_payments: [],
      missing_payments: [],
      payment_summary: {}
    };

    console.log('💰 Financial Reconciliation System initialized');
  }

  /**
   * Parse all CSV files in Statements directory
   */
  async parseAllStatements() {
    console.log('📊 Parsing bank statements from CSV files...');
    
    try {
      const files = await fs.readdir(this.statementsPath);
      const csvFiles = files.filter(file => file.toLowerCase().endsWith('.csv'));
      
      console.log(`   📁 Found ${csvFiles.length} CSV files to process`);
      
      for (const csvFile of csvFiles) {
        console.log(`   📄 Processing: ${csvFile}`);
        await this.parseCsvStatement(path.join(this.statementsPath, csvFile));
      }
      
      console.log(`✅ Parsed ${this.bankTransactions.length} total transactions`);
      return { success: true, transactions: this.bankTransactions.length };
      
    } catch (error) {
      console.error('❌ Failed to parse bank statements:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Parse individual CSV statement
   */
  async parseCsvStatement(filePath) {
    return new Promise((resolve, reject) => {
      const transactions = [];
      
      createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          // Parse Chase bank CSV format
          if (row.Type === 'ACH_CREDIT' || row.Type === 'WIRE_INCOMING') {
            const transaction = {
              date: row['Posting Date'],
              description: row.Description,
              amount: parseFloat(row.Amount),
              type: row.Type,
              balance: parseFloat(row.Balance),
              source_file: path.basename(filePath),
              company_extracted: this.extractCompanyName(row.Description),
              payment_type: row.Type === 'WIRE_INCOMING' ? 'wire' : 'ach',
              transaction_id: this.generateTransactionId(row)
            };
            transactions.push(transaction);
          }
        })
        .on('end', () => {
          this.bankTransactions.push(...transactions);
          console.log(`     💰 Found ${transactions.length} incoming payments`);
          resolve(transactions);
        })
        .on('error', reject);
    });
  }

  /**
   * Extract company name from transaction description
   */
  extractCompanyName(description) {
    // Extract company names from common formats
    const patterns = [
      /ORIG CO NAME:([^A-Z]+)/i,
      /B\/O:\s*([^\/\r\n]+)/i,
      /NAME:([^TRN:]+)/i
    ];
    
    for (const pattern of patterns) {
      const match = description.match(pattern);
      if (match) {
        return match[1].trim().replace(/\s+/g, ' ');
      }
    }
    
    // Fallback: look for known company names
    const knownCompanies = ['LIFESCAN', 'PROJECTOR.IS', 'SCREENMEET'];
    for (const company of knownCompanies) {
      if (description.toUpperCase().includes(company)) {
        return company;
      }
    }
    
    return 'UNKNOWN';
  }

  /**
   * Generate unique transaction ID
   */
  generateTransactionId(row) {
    const trace = row.Description.match(/TRN:\s*(\w+)/);
    return trace ? trace[1] : `${row['Posting Date']}_${Math.abs(parseFloat(row.Amount) * 100)}`;
  }

  /**
   * Reconcile payments with HubSpot deals
   */
  async reconcileWithDeals() {
    console.log('🔍 Reconciling bank payments with HubSpot deals...');
    
    try {
      // Get all contacts with deals from relationship graph
      const allContacts = await this.graph.getAllVIPContacts();
      const contactsWithDeals = [];
      
      console.log(`   👥 Analyzing ${allContacts.contacts?.length || 0} contacts for deal reconciliation...`);
      
      // Get HubSpot deal data for each contact
      for (const contact of (allContacts.contacts || [])) {
        if (!contact.email) continue;
        
        try {
          const hubspotContact = await this.hubspot.findContactByEmail(contact.email);
          if (hubspotContact.contact && hubspotContact.contact.deals && hubspotContact.contact.deals.length > 0) {
            contactsWithDeals.push({
              ...contact,
              hubspot_id: hubspotContact.contact.id,
              deals: hubspotContact.contact.deals,
              total_deal_value: hubspotContact.contact.dealValue || 0
            });
          }
        } catch (error) {
          console.log(`     ⚠️  Could not fetch deals for ${contact.email}: ${error.message}`);
        }
      }
      
      console.log(`   💼 Found ${contactsWithDeals.length} contacts with active deals`);
      
      // Reconcile payments with contacts
      await this.matchPaymentsToContacts(contactsWithDeals);
      
      // Generate reconciliation summary
      const summary = this.generateReconciliationSummary();
      
      return { success: true, summary, contacts_with_deals: contactsWithDeals.length };
      
    } catch (error) {
      console.error('❌ Deal reconciliation failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Match payments to contacts and their deals
   */
  async matchPaymentsToContacts(contactsWithDeals) {
    console.log('   🎯 Matching payments to specific contacts...');
    
    for (const contact of contactsWithDeals) {
      const matchingPayments = this.findPaymentsForContact(contact);
      
      if (matchingPayments.length > 0) {
        const totalReceived = matchingPayments.reduce((sum, payment) => sum + payment.amount, 0);
        
        console.log(`     💰 ${contact.name}: Found ${matchingPayments.length} payments totaling $${totalReceived.toLocaleString()}`);
        
        this.reconciliationData.matched_payments.push({
          contact: contact,
          payments: matchingPayments,
          total_received: totalReceived,
          total_expected: contact.total_deal_value,
          payment_status: this.calculatePaymentStatus(totalReceived, contact.total_deal_value),
          deals: contact.deals
        });
        
        this.reconciliationData.total_payments_received += totalReceived;
        
        // Update payment summary by company
        const companyKey = matchingPayments[0].company_extracted || contact.name;
        if (!this.reconciliationData.payment_summary[companyKey]) {
          this.reconciliationData.payment_summary[companyKey] = {
            total_received: 0,
            payment_count: 0,
            latest_payment_date: null
          };
        }
        
        this.reconciliationData.payment_summary[companyKey].total_received += totalReceived;
        this.reconciliationData.payment_summary[companyKey].payment_count += matchingPayments.length;
        
        // Find latest payment date
        const latestDate = matchingPayments.reduce((latest, payment) => {
          const paymentDate = new Date(payment.date);
          return paymentDate > latest ? paymentDate : latest;
        }, new Date('1900-01-01'));
        
        this.reconciliationData.payment_summary[companyKey].latest_payment_date = latestDate.toISOString().split('T')[0];
      }
    }
    
    // Find unmatched payments
    const matchedTransactionIds = new Set();
    this.reconciliationData.matched_payments.forEach(match => {
      match.payments.forEach(payment => matchedTransactionIds.add(payment.transaction_id));
    });
    
    this.reconciliationData.unmatched_payments = this.bankTransactions.filter(
      transaction => !matchedTransactionIds.has(transaction.transaction_id)
    );
    
    console.log(`     ✅ Matched ${this.reconciliationData.matched_payments.length} contacts with payments`);
    console.log(`     ⚠️  Found ${this.reconciliationData.unmatched_payments.length} unmatched payments`);
  }

  /**
   * Find payments for a specific contact
   */
  findPaymentsForContact(contact) {
    const contactName = contact.name.toLowerCase();
    const contactEmail = contact.email.toLowerCase();
    const companyName = (contact.business_context || '').toLowerCase();
    
    return this.bankTransactions.filter(transaction => {
      const description = transaction.description.toLowerCase();
      const company = transaction.company_extracted.toLowerCase();
      
      // Direct company name matches
      if (company.includes('lifescan') && contactEmail.includes('lifescan')) return true;
      if (company.includes('projector') && contactEmail.includes('screenmeet')) return true;
      if (description.includes('projector') && contactEmail.includes('screenmeet')) return true;
      
      // Email domain matching
      const emailDomain = contactEmail.split('@')[1];
      if (emailDomain && description.includes(emailDomain.replace('.com', ''))) return true;
      
      // Company name matching
      if (companyName && company.includes(companyName)) return true;
      
      // Contact name matching (partial)
      const nameParts = contactName.split(' ');
      for (const part of nameParts) {
        if (part.length > 3 && description.includes(part)) return true;
      }
      
      return false;
    });
  }

  /**
   * Calculate payment status
   */
  calculatePaymentStatus(received, expected) {
    if (expected === 0) return 'no_deal_value';
    
    const percentage = (received / expected) * 100;
    
    if (percentage >= 95) return 'fully_paid';
    if (percentage >= 45 && percentage <= 55) return 'half_paid';
    if (percentage > 0) return 'partially_paid';
    return 'no_payment';
  }

  /**
   * Generate reconciliation summary
   */
  generateReconciliationSummary() {
    const summary = {
      total_payments_received: this.reconciliationData.total_payments_received,
      total_transactions: this.bankTransactions.length,
      matched_contacts: this.reconciliationData.matched_payments.length,
      unmatched_payments_count: this.reconciliationData.unmatched_payments.length,
      unmatched_payments_value: this.reconciliationData.unmatched_payments.reduce((sum, p) => sum + p.amount, 0),
      
      payment_status_breakdown: {
        fully_paid: this.reconciliationData.matched_payments.filter(m => m.payment_status === 'fully_paid').length,
        half_paid: this.reconciliationData.matched_payments.filter(m => m.payment_status === 'half_paid').length,
        partially_paid: this.reconciliationData.matched_payments.filter(m => m.payment_status === 'partially_paid').length,
        no_payment: this.reconciliationData.matched_payments.filter(m => m.payment_status === 'no_payment').length
      },
      
      top_paying_companies: Object.entries(this.reconciliationData.payment_summary)
        .sort(([,a], [,b]) => b.total_received - a.total_received)
        .slice(0, 10)
        .map(([company, data]) => ({ company, ...data }))
    };
    
    return summary;
  }

  /**
   * Generate detailed financial reconciliation report
   */
  async generateFinancialReport() {
    console.log('📊 Generating comprehensive financial reconciliation report...');
    
    try {
      // Parse statements
      await this.parseAllStatements();
      
      // Reconcile with deals
      const reconciliationResult = await this.reconcileWithDeals();
      
      if (!reconciliationResult.success) {
        throw new Error(reconciliationResult.error);
      }
      
      const report = {
        generated_at: new Date().toISOString(),
        reconciliation_summary: reconciliationResult.summary,
        
        detailed_matches: this.reconciliationData.matched_payments.map(match => ({
          contact_name: match.contact.name,
          contact_email: match.contact.email,
          total_received: match.total_received,
          total_expected: match.total_expected,
          payment_status: match.payment_status,
          deal_count: match.deals?.length || 0,
          payments: match.payments.map(p => ({
            date: p.date,
            amount: p.amount,
            company: p.company_extracted,
            type: p.payment_type
          }))
        })),
        
        unmatched_payments: this.reconciliationData.unmatched_payments.map(p => ({
          date: p.date,
          amount: p.amount,
          company: p.company_extracted,
          description: p.description.substring(0, 100) + '...'
        })),
        
        financial_insights: this.generateFinancialInsights()
      };
      
      // Store in application state
      await this.appState.storeState('financial_reconciliation_report', report, 'financial_analysis', {
        version: '1.0',
        includes_bank_statements: true,
        includes_hubspot_deals: true
      });
      
      return report;
      
    } catch (error) {
      console.error('❌ Financial report generation failed:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Generate financial insights from reconciliation data
   */
  generateFinancialInsights() {
    const insights = [];
    
    // Payment timing insights
    const lifescanPayments = this.reconciliationData.matched_payments.find(m => 
      m.contact.email.includes('lifescan')
    );
    
    if (lifescanPayments && lifescanPayments.payment_status === 'fully_paid') {
      insights.push({
        type: 'payment_confirmation',
        priority: 'high',
        insight: `LifeScan paid $${lifescanPayments.total_received.toLocaleString()} as confirmed in bank statements`,
        action: 'Update HubSpot deal status to reflect full payment received'
      });
    }
    
    // ScreenMeet payment tracking
    const screenMeetPayments = this.reconciliationData.matched_payments.find(m => 
      m.contact.email.includes('screenmeet')
    );
    
    if (screenMeetPayments) {
      if (screenMeetPayments.payment_status === 'half_paid') {
        insights.push({
          type: 'milestone_payment_confirmed',
          priority: 'medium',
          insight: `ScreenMeet 50% milestone payment ($${screenMeetPayments.total_received.toLocaleString()}) confirmed in bank statements`,
          action: 'Invoice remaining 50% after deliverable acceptance'
        });
      }
    }
    
    // Unmatched payments analysis
    const significantUnmatched = this.reconciliationData.unmatched_payments.filter(p => p.amount > 5000);
    if (significantUnmatched.length > 0) {
      insights.push({
        type: 'unmatched_payments',
        priority: 'medium',
        insight: `${significantUnmatched.length} significant unmatched payments worth $${significantUnmatched.reduce((s, p) => s + p.amount, 0).toLocaleString()}`,
        action: 'Review unmatched payments for potential new clients or deals'
      });
    }
    
    return insights;
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.hubspot.isConnected() && this.graph.isConnected();
  }
}

// Singleton instance
let financialReconciliation = null;

function getFinancialReconciliation() {
  if (!financialReconciliation) {
    financialReconciliation = new FinancialReconciliation();
  }
  return financialReconciliation;
}

module.exports = { FinancialReconciliation, getFinancialReconciliation };