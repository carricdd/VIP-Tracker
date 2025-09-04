/**
 * VIP Tracker - Multi-Contract Financial Reconciliation
 * Handles complex client relationships with multiple simultaneous contracts
 * Specifically designed for clients like LifeScan with multiple work orders
 */

const { getFinancialReconciliation } = require('./financial-reconciliation');
const { getHubSpotClient } = require('../integrations/hubspot-client');
const { getApplicationState } = require('../database/application-state');

class MultiContractReconciliation {
  constructor() {
    this.financialRecon = getFinancialReconciliation();
    this.hubspot = getHubSpotClient();
    this.appState = getApplicationState();
    
    // Define known multi-contract clients
    this.multiContractClients = {
      'arothkop@corp.lifescan.com': {
        client_name: 'LifeScan Global',
        contracts: {
          'work_order_2': {
            description: 'Personal consulting time',
            type: 'hourly_consulting',
            payment_pattern: 'monthly',
            expected_rate: 206.10
          },
          'work_order_3': {
            description: 'Security operations services',
            type: 'fixed_price',
            amount: 78000,
            hubspot_deal_id: null, // Will be populated
            status: 'should_be_closed_won'
          },
          'work_order_4': {
            description: 'Additional services',
            type: 'hourly',
            hours: 145,
            rate: 206.10,
            calculated_amount: 145 * 206.10
          },
          'extensions': {
            'wo2_extension': {
              description: 'Extension of Work Order #2 - ongoing',
              status: 'active'
            },
            'wo3_extension': {
              description: 'Extension of Work Order #3 - ongoing', 
              status: 'active'
            }
          }
        }
      }
    };
    
    console.log('🔄 Multi-Contract Reconciliation System initialized');
  }

  /**
   * Analyze multi-contract client payments
   */
  async analyzeMultiContractPayments(clientEmail) {
    console.log(`📊 Analyzing multi-contract payments for ${clientEmail}...`);
    
    if (!this.multiContractClients[clientEmail]) {
      return { error: 'Client not configured for multi-contract analysis' };
    }
    
    const clientConfig = this.multiContractClients[clientEmail];
    
    try {
      // Get all payments for this client
      await this.financialRecon.parseAllStatements();
      const clientPayments = this.getClientPayments(clientEmail);
      
      console.log(`   💰 Found ${clientPayments.length} payments for ${clientConfig.client_name}`);
      
      // Get HubSpot deal information
      const hubspotData = await this.getHubSpotDeals(clientEmail);
      
      // Reconcile payments against contracts
      const reconciliation = this.reconcilePaymentsToContracts(clientPayments, clientConfig, hubspotData);
      
      // Generate insights and recommendations
      const insights = this.generateMultiContractInsights(reconciliation, clientConfig);
      
      return {
        client_name: clientConfig.client_name,
        client_email: clientEmail,
        total_payments_received: clientPayments.reduce((sum, p) => sum + p.amount, 0),
        payment_count: clientPayments.length,
        contract_reconciliation: reconciliation,
        hubspot_data: hubspotData,
        insights: insights,
        recommended_actions: this.getRecommendedActions(reconciliation, clientConfig)
      };
      
    } catch (error) {
      console.error(`❌ Multi-contract analysis failed for ${clientEmail}:`, error.message);
      return { error: error.message };
    }
  }

  /**
   * Get all payments for a specific client
   */
  getClientPayments(clientEmail) {
    const clientDomain = clientEmail.split('@')[1];
    const companyKeywords = [];
    
    // Add specific keywords based on client
    if (clientEmail.includes('lifescan')) {
      companyKeywords.push('lifescan', 'lifesca');
    }
    
    return this.financialRecon.bankTransactions.filter(transaction => {
      const description = transaction.description.toLowerCase();
      const company = transaction.company_extracted.toLowerCase();
      
      // Check for company keywords
      for (const keyword of companyKeywords) {
        if (company.includes(keyword) || description.includes(keyword)) {
          return true;
        }
      }
      
      return false;
    });
  }

  /**
   * Get HubSpot deal information for client
   */
  async getHubSpotDeals(clientEmail) {
    try {
      const hubspotContact = await this.hubspot.findContactByEmail(clientEmail);
      if (hubspotContact.contact && hubspotContact.contact.deals) {
        return {
          contact_id: hubspotContact.contact.id,
          deals: hubspotContact.contact.deals,
          total_deal_value: hubspotContact.contact.dealValue || 0
        };
      }
      return { deals: [] };
    } catch (error) {
      console.log(`⚠️  Could not fetch HubSpot deals: ${error.message}`);
      return { deals: [], error: error.message };
    }
  }

  /**
   * Reconcile payments to specific contracts
   */
  reconcilePaymentsToContracts(payments, clientConfig, hubspotData) {
    const reconciliation = {
      total_received: payments.reduce((sum, p) => sum + p.amount, 0),
      payments_by_period: this.groupPaymentsByPeriod(payments),
      contract_analysis: {},
      payment_allocation: {
        allocated: [],
        unallocated: [...payments] // Start with all unallocated
      }
    };
    
    // Analyze each contract
    Object.entries(clientConfig.contracts).forEach(([contractId, contractConfig]) => {
      if (contractConfig.type && contractConfig.type !== 'extensions') {
        reconciliation.contract_analysis[contractId] = this.analyzeContractPayments(
          contractId, 
          contractConfig, 
          payments, 
          hubspotData
        );
      }
    });
    
    return reconciliation;
  }

  /**
   * Group payments by time period for analysis
   */
  groupPaymentsByPeriod(payments) {
    const byMonth = {};
    const byQuarter = {};
    
    payments.forEach(payment => {
      const date = new Date(payment.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const quarter = Math.ceil((date.getMonth() + 1) / 3);
      const quarterKey = `${date.getFullYear()}-Q${quarter}`;
      
      if (!byMonth[monthKey]) byMonth[monthKey] = [];
      if (!byQuarter[quarterKey]) byQuarter[quarterKey] = [];
      
      byMonth[monthKey].push(payment);
      byQuarter[quarterKey].push(payment);
    });
    
    return { by_month: byMonth, by_quarter: byQuarter };
  }

  /**
   * Analyze payments for a specific contract
   */
  analyzeContractPayments(contractId, contractConfig, allPayments, hubspotData) {
    const analysis = {
      contract_id: contractId,
      contract_type: contractConfig.type,
      description: contractConfig.description,
      expected_amount: contractConfig.amount || (contractConfig.hours * contractConfig.rate),
      status: 'analyzing'
    };
    
    // Special handling for different contract types
    switch (contractConfig.type) {
      case 'fixed_price':
        analysis.payment_status = this.analyzeFixedPriceContract(contractConfig, allPayments, hubspotData);
        break;
        
      case 'hourly_consulting':
        analysis.payment_status = this.analyzeHourlyContract(contractConfig, allPayments);
        break;
        
      case 'hourly':
        analysis.payment_status = this.analyzeHourlyContract(contractConfig, allPayments);
        break;
        
      default:
        analysis.payment_status = { status: 'unknown_type' };
    }
    
    return analysis;
  }

  /**
   * Analyze fixed price contract (like Work Order #3)
   */
  analyzeFixedPriceContract(contractConfig, allPayments, hubspotData) {
    const expectedAmount = contractConfig.amount;
    const totalReceived = allPayments.reduce((sum, p) => sum + p.amount, 0);
    
    // Check HubSpot deal status
    const matchingDeal = hubspotData.deals?.find(d => 
      Math.abs(parseFloat(d.amount || 0) - expectedAmount) < 1000
    );
    
    return {
      status: totalReceived >= expectedAmount ? 'fully_paid' : 'payment_received',
      expected_amount: expectedAmount,
      total_received: totalReceived,
      payment_percentage: (totalReceived / expectedAmount * 100).toFixed(1),
      hubspot_deal: matchingDeal ? {
        id: matchingDeal.id,
        name: matchingDeal.name,
        stage: matchingDeal.stage,
        amount: matchingDeal.amount,
        should_be_closed_won: contractConfig.status === 'should_be_closed_won'
      } : null,
      recommendation: totalReceived >= expectedAmount && matchingDeal?.stage !== 'closedwon' ? 
        'update_hubspot_to_closed_won' : 'monitor'
    };
  }

  /**
   * Analyze hourly contract payments
   */
  analyzeHourlyContract(contractConfig, allPayments) {
    const totalReceived = allPayments.reduce((sum, p) => sum + p.amount, 0);
    
    return {
      status: 'ongoing_hourly',
      total_received: totalReceived,
      expected_rate: contractConfig.expected_rate || contractConfig.rate,
      estimated_hours_paid: contractConfig.expected_rate ? 
        (totalReceived / contractConfig.expected_rate).toFixed(1) : 'unknown',
      recommendation: 'track_monthly_payments'
    };
  }

  /**
   * Generate insights for multi-contract client
   */
  generateMultiContractInsights(reconciliation, clientConfig) {
    const insights = [];
    
    // Analyze Work Order #3 specifically
    const wo3Analysis = reconciliation.contract_analysis['work_order_3'];
    if (wo3Analysis && wo3Analysis.payment_status.recommendation === 'update_hubspot_to_closed_won') {
      insights.push({
        type: 'hubspot_update_required',
        priority: 'high',
        insight: `Work Order #3 ($78,000) is fully paid but HubSpot deal shows stage: ${wo3Analysis.payment_status.hubspot_deal?.stage}`,
        action: 'Update HubSpot deal to closed-won status',
        deal_id: wo3Analysis.payment_status.hubspot_deal?.id
      });
    }
    
    // Check for regular payment patterns (Work Order #2)
    const monthlyPayments = Object.values(reconciliation.payments_by_period.by_month);
    if (monthlyPayments.length >= 3) {
      insights.push({
        type: 'regular_payment_pattern',
        priority: 'medium',
        insight: `Regular monthly payments detected (${monthlyPayments.length} months) - indicates ongoing Work Order #2`,
        action: 'Continue monthly invoicing for consulting time'
      });
    }
    
    // Total relationship value
    const totalValue = Object.values(reconciliation.contract_analysis)
      .reduce((sum, contract) => sum + (contract.expected_amount || 0), 0);
    
    if (totalValue > 100000) {
      insights.push({
        type: 'high_value_relationship',
        priority: 'high',
        insight: `Total contract value exceeds $${totalValue.toLocaleString()} - strategic client relationship`,
        action: 'Prioritize relationship management and ensure contract extensions'
      });
    }
    
    return insights;
  }

  /**
   * Get recommended actions for multi-contract client
   */
  getRecommendedActions(reconciliation, clientConfig) {
    const actions = [];
    
    // Check Work Order #3 HubSpot status
    const wo3Analysis = reconciliation.contract_analysis['work_order_3'];
    if (wo3Analysis?.payment_status.recommendation === 'update_hubspot_to_closed_won') {
      actions.push({
        priority: 'high',
        category: 'hubspot_update',
        action: 'Update Work Order #3 deal to closed-won in HubSpot',
        deal_id: wo3Analysis.payment_status.hubspot_deal?.id,
        current_stage: wo3Analysis.payment_status.hubspot_deal?.stage,
        expected_stage: 'closedwon'
      });
    }
    
    // Track ongoing extensions
    if (clientConfig.contracts.extensions) {
      Object.entries(clientConfig.contracts.extensions).forEach(([extId, extConfig]) => {
        if (extConfig.status === 'active') {
          actions.push({
            priority: 'medium',
            category: 'contract_management',
            action: `Monitor and invoice for ${extConfig.description}`,
            contract_type: 'extension'
          });
        }
      });
    }
    
    return actions;
  }

  /**
   * Generate comprehensive multi-contract report
   */
  async generateMultiContractReport() {
    console.log('📊 Generating multi-contract reconciliation report...');
    
    const reports = {};
    
    for (const [clientEmail, clientConfig] of Object.entries(this.multiContractClients)) {
      console.log(`\n🔍 Analyzing ${clientConfig.client_name}...`);
      reports[clientEmail] = await this.analyzeMultiContractPayments(clientEmail);
    }
    
    // Store comprehensive report
    await this.appState.storeState('multi_contract_reconciliation', {
      generated_at: new Date().toISOString(),
      client_reports: reports,
      summary: this.generateReportSummary(reports)
    }, 'financial_analysis', {
      version: '1.0',
      includes_multi_contract_tracking: true
    });
    
    return reports;
  }

  /**
   * Generate summary across all multi-contract clients
   */
  generateReportSummary(reports) {
    const summary = {
      total_clients: Object.keys(reports).length,
      total_payments_tracked: 0,
      total_value_tracked: 0,
      hubspot_updates_needed: 0,
      active_contracts: 0
    };
    
    Object.values(reports).forEach(report => {
      if (!report.error) {
        summary.total_payments_tracked += report.payment_count || 0;
        summary.total_value_tracked += report.total_payments_received || 0;
        
        // Count HubSpot updates needed
        const hubspotUpdates = report.recommended_actions?.filter(a => a.category === 'hubspot_update') || [];
        summary.hubspot_updates_needed += hubspotUpdates.length;
        
        // Count active contracts
        if (report.contract_reconciliation?.contract_analysis) {
          summary.active_contracts += Object.keys(report.contract_reconciliation.contract_analysis).length;
        }
      }
    });
    
    return summary;
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.financialRecon.isConnected();
  }
}

// Singleton instance
let multiContractRecon = null;

function getMultiContractReconciliation() {
  if (!multiContractRecon) {
    multiContractRecon = new MultiContractReconciliation();
  }
  return multiContractRecon;
}

module.exports = { MultiContractReconciliation, getMultiContractReconciliation };