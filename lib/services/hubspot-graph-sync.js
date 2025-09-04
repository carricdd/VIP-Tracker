/**
 * VIP Tracker - HubSpot to Supabase Graph Synchronization Service
 * Scalable and repeatable sync system for CRM data integration
 */

const { getHubSpotClient } = require('../integrations/hubspot-client');
const { getRelationshipGraph } = require('../database/relationship-graph');
const { getSupabaseClient } = require('../database/supabase-client');
const { getApplicationState } = require('../database/application-state');

class HubSpotGraphSync {
  constructor() {
    this.hubspot = getHubSpotClient();
    this.graph = getRelationshipGraph();
    this.supabase = getSupabaseClient();
    this.appState = getApplicationState();
    
    this.syncStats = {
      contacts_processed: 0,
      deals_processed: 0,
      vip_contacts_updated: 0,
      errors: [],
      start_time: null,
      end_time: null
    };

    console.log('🔄 HubSpot Graph Sync Service initialized');
  }

  /**
   * Full synchronization: contacts + deals + opportunities
   */
  async runFullSync(options = {}) {
    const { 
      contactLimit = 100, 
      forceUpdate = false,
      includeDeals = true,
      storeState = true 
    } = options;

    console.log('🚀 Starting full HubSpot → Supabase Graph synchronization...');
    this.syncStats.start_time = new Date().toISOString();

    try {
      // Step 1: Verify connections
      const connectionStatus = await this.verifyConnections();
      if (!connectionStatus.allConnected) {
        throw new Error(`Connection failure: ${JSON.stringify(connectionStatus.errors)}`);
      }

      // Step 2: Sync contacts with VIP scoring
      console.log(`📋 Syncing up to ${contactLimit} contacts from HubSpot...`);
      const contactResults = await this.syncContacts(contactLimit, forceUpdate);
      
      // Step 3: Sync deals and opportunities if requested
      if (includeDeals && contactResults.success) {
        console.log('💼 Syncing associated deals and opportunities...');
        const dealResults = await this.syncDealsForContacts(contactResults.contacts);
        this.syncStats.deals_processed = dealResults.dealsProcessed;
      }

      // Step 4: Update VIP contact configurations
      console.log('👑 Updating VIP contact priorities based on HubSpot data...');
      await this.updateVIPConfigurations(contactResults.contacts);

      // Step 5: Store sync state for future reference
      if (storeState) {
        await this.recordSyncState();
      }

      this.syncStats.end_time = new Date().toISOString();
      const duration = (new Date(this.syncStats.end_time) - new Date(this.syncStats.start_time)) / 1000;

      console.log('✅ HubSpot Graph Sync completed successfully');
      console.log(`   📊 Stats: ${this.syncStats.contacts_processed} contacts, ${this.syncStats.deals_processed} deals`);
      console.log(`   👑 VIP Updates: ${this.syncStats.vip_contacts_updated} contacts updated`);
      console.log(`   ⏱️  Duration: ${duration.toFixed(1)}s`);

      return {
        success: true,
        stats: this.syncStats,
        duration: duration
      };

    } catch (error) {
      this.syncStats.errors.push(error.message);
      this.syncStats.end_time = new Date().toISOString();
      
      console.log(`❌ HubSpot Graph Sync failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
        stats: this.syncStats
      };
    }
  }

  /**
   * Verify all required connections
   */
  async verifyConnections() {
    const status = {
      hubspot: false,
      supabase: false,
      graph: false,
      allConnected: false,
      errors: []
    };

    try {
      // Test HubSpot
      if (this.hubspot.isConnected()) {
        const hubspotTest = await this.hubspot.testConnection();
        status.hubspot = hubspotTest.connected;
        if (!hubspotTest.connected) {
          status.errors.push(`HubSpot: ${hubspotTest.error}`);
        }
      } else {
        status.errors.push('HubSpot: Client not initialized');
      }

      // Test Supabase
      status.supabase = this.supabase.isConnected();
      if (!status.supabase) {
        status.errors.push('Supabase: Not connected');
      }

      // Test Graph
      status.graph = this.graph.isConnected();
      if (!status.graph) {
        status.errors.push('Relationship Graph: Not connected');
      }

      status.allConnected = status.hubspot && status.supabase && status.graph;
      return status;

    } catch (error) {
      status.errors.push(`Connection test failed: ${error.message}`);
      return status;
    }
  }

  /**
   * Sync contacts from HubSpot to Supabase graph
   */
  async syncContacts(limit = 100, forceUpdate = false) {
    try {
      console.log(`  📥 Fetching up to ${limit} contacts from HubSpot...`);
      const hubspotResult = await this.hubspot.getContacts(limit);
      
      if (!hubspotResult.contacts || hubspotResult.error) {
        throw new Error(`HubSpot contact fetch failed: ${hubspotResult.error}`);
      }

      const contacts = hubspotResult.contacts;
      console.log(`  ✅ Retrieved ${contacts.length} contacts from HubSpot`);

      const syncedContacts = [];
      for (const contact of contacts) {
        try {
          // Create enhanced context data for relationship graph
          const contextData = {
            name: contact.name,
            company: contact.company,
            title: contact.title,
            priority_score: contact.vipPotential,
            relationship_strength: this.assessRelationshipStrength(contact),
            business_context: this.createBusinessContext(contact),
            communication_style: 'standard',
            patterns_detected: [`hubspot_sync_${new Date().getDate()}`],
            hubspot_data: {
              id: contact.id,
              lead_status: contact.leadStatus,
              hub_score: contact.hubScore,
              created_date: contact.createdDate
            }
          };

          // Store in relationship graph
          const storeResult = await this.graph.storeContactContext(contact.email, contextData);
          
          if (storeResult.stored) {
            syncedContacts.push({
              ...contact,
              graph_stored: true,
              context_data: contextData
            });
            console.log(`    ✅ Synced: ${contact.name} <${contact.email}> (Score: ${contact.vipPotential})`);
          } else {
            console.log(`    ⚠️  Failed to sync ${contact.email}: ${storeResult.error}`);
          }

          this.syncStats.contacts_processed++;

        } catch (contactError) {
          console.log(`    ❌ Error syncing ${contact.email}: ${contactError.message}`);
          this.syncStats.errors.push(`Contact ${contact.email}: ${contactError.message}`);
        }
      }

      return {
        success: true,
        contacts: syncedContacts,
        total_fetched: contacts.length,
        total_synced: syncedContacts.length
      };

    } catch (error) {
      throw new Error(`Contact sync failed: ${error.message}`);
    }
  }

  /**
   * Sync deals and opportunities for contacts
   */
  async syncDealsForContacts(contacts) {
    let dealsProcessed = 0;
    
    console.log(`  💼 Processing deals for ${contacts.length} contacts...`);

    for (const contact of contacts) {
      if (!contact.id) continue;

      try {
        // Get deals for this contact using direct contact ID
        const dealsResult = await this.hubspot.getContactDeals(contact.id);
        
        if (dealsResult.deals && dealsResult.deals.length > 0) {
          console.log(`    💰 Found ${dealsResult.deals.length} deals for ${contact.name}`);
          
          // Update contact context with deal information
          const updatedContext = {
            ...contact.context_data,
            deal_information: {
              active_deals: dealsResult.deals.length,
              total_deal_value: dealsResult.deals.reduce((sum, deal) => 
                sum + (parseFloat(deal.amount) || 0), 0),
              pipeline_stages: dealsResult.deals.map(deal => deal.stage),
              recent_deals: dealsResult.deals.slice(0, 3) // Store top 3 deals
            },
            patterns_detected: [
              ...contact.context_data.patterns_detected,
              `active_deals_${dealsResult.deals.length}`,
              dealsResult.deals.some(d => parseFloat(d.amount) > 50000) ? 'high_value_deals' : 'standard_deals'
            ]
          };

          // Update relationship graph with deal context
          await this.graph.storeContactContext(contact.email, updatedContext);
          dealsProcessed += dealsResult.deals.length;
        }

      } catch (dealError) {
        console.log(`    ⚠️  Deal sync failed for ${contact.name}: ${dealError.message}`);
        this.syncStats.errors.push(`Deals for ${contact.email}: ${dealError.message}`);
      }
    }

    return { dealsProcessed };
  }

  /**
   * Update VIP contact configurations based on HubSpot data
   */
  async updateVIPConfigurations(contacts) {
    const vipThreshold = 7.0;
    const highValueContacts = contacts.filter(c => c.vipPotential >= vipThreshold);
    
    console.log(`  👑 Found ${highValueContacts.length} high-value contacts (score >= ${vipThreshold})`);

    for (const contact of highValueContacts) {
      try {
        // Update priority in relationship graph
        const reasoning = `HubSpot VIP Score: ${contact.vipPotential}, Lead Status: ${contact.leadStatus}`;
        await this.graph.updateContactPriority(contact.email, contact.vipPotential, reasoning);
        
        this.syncStats.vip_contacts_updated++;
        
      } catch (error) {
        console.log(`    ⚠️  VIP update failed for ${contact.email}: ${error.message}`);
      }
    }
  }

  /**
   * Assess relationship strength based on HubSpot data
   */
  assessRelationshipStrength(contact) {
    if (contact.leadStatus === 'customer') return 'strong';
    if (contact.leadStatus === 'opportunity') return 'developing';
    if (contact.hubScore > 60) return 'developing';
    if (contact.hubScore > 30) return 'weak';
    return 'unknown';
  }

  /**
   * Create business context from HubSpot data
   */
  createBusinessContext(contact) {
    const contexts = [];
    
    if (contact.company) contexts.push(`company_${contact.company.toLowerCase().replace(/\s+/g, '_')}`);
    if (contact.leadStatus) contexts.push(`lead_${contact.leadStatus}`);
    if (contact.title) {
      const title = contact.title.toLowerCase();
      if (title.includes('ceo') || title.includes('founder')) contexts.push('executive');
      else if (title.includes('vp') || title.includes('director')) contexts.push('senior_management');
      else if (title.includes('manager')) contexts.push('management');
    }
    
    return contexts.join(',') || 'standard_contact';
  }

  /**
   * Record sync state for future reference and context preservation
   */
  async recordSyncState() {
    const syncState = {
      last_sync: this.syncStats.start_time,
      contacts_in_graph: this.syncStats.contacts_processed,
      deals_in_graph: this.syncStats.deals_processed,
      vip_updates: this.syncStats.vip_contacts_updated,
      errors_encountered: this.syncStats.errors.length,
      integration_health: {
        hubspot: 'active',
        supabase_graph: 'active',
        zep_cloud: 'deprecated'
      },
      next_recommended_sync: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };

    await this.appState.storeState('hubspot_sync_status', syncState, 'integration_sync', {
      sync_version: '2.0',
      architecture: 'hubspot_to_supabase_graph'
    });

    // Also store current architecture reminder
    await this.appState.storeState('current_graph_db', 
      'Supabase emergency relationship graph (analysis_results table)', 
      'architecture_reminder',
      { 
        zep_status: 'deprecated_due_to_api_issues',
        table_used: 'analysis_results',
        status_filter: 'relationship_context'
      }
    );
  }

  /**
   * Quick sync - just high-priority contacts and recent deals
   */
  async runQuickSync() {
    console.log('⚡ Running quick HubSpot sync (high-priority only)...');
    
    // Get only high-scoring contacts
    const contactResult = await this.hubspot.getContacts(20);
    if (!contactResult.contacts) {
      throw new Error('Quick sync failed - no contacts retrieved');
    }

    const highPriorityContacts = contactResult.contacts
      .filter(c => c.vipPotential >= 7.0)
      .slice(0, 10);

    console.log(`⚡ Quick sync: processing ${highPriorityContacts.length} high-priority contacts`);

    for (const contact of highPriorityContacts) {
      const contextData = {
        name: contact.name,
        company: contact.company,
        priority_score: contact.vipPotential,
        relationship_strength: this.assessRelationshipStrength(contact),
        business_context: this.createBusinessContext(contact),
        sync_type: 'quick_sync',
        patterns_detected: ['high_priority_quick_sync']
      };

      await this.graph.storeContactContext(contact.email, contextData);
    }

    return {
      success: true,
      contacts_synced: highPriorityContacts.length,
      sync_type: 'quick'
    };
  }

  /**
   * Get sync status and recommendations
   */
  async getSyncStatus() {
    const lastSyncState = await this.appState.getState('hubspot_sync_status', 'integration_sync');
    const architectureReminder = await this.appState.getState('current_graph_db', 'architecture_reminder');
    
    return {
      last_sync: lastSyncState?.state?.parsed_value || null,
      current_architecture: architectureReminder?.state?.parsed_value || 'Supabase graph (emergency)',
      hubspot_connected: this.hubspot.isConnected(),
      graph_connected: this.graph.isConnected(),
      recommendations: await this.getSyncRecommendations()
    };
  }

  /**
   * Get recommendations for next sync based on current state
   */
  async getSyncRecommendations() {
    try {
      const graphStats = await this.graph.getRelationshipStats();
      const hubspotStats = await this.hubspot.getUsageStats();
      
      const recommendations = [];
      
      if (!graphStats.stats || graphStats.stats.total_contacts < 20) {
        recommendations.push('Run full sync - contact graph appears empty');
      }
      
      if (hubspotStats.stats && hubspotStats.stats.usagePercent < 50) {
        recommendations.push('API usage low - safe to run comprehensive sync');
      }
      
      if (recommendations.length === 0) {
        recommendations.push('System healthy - consider quick sync for recent updates');
      }

      return recommendations;

    } catch (error) {
      return ['Error analyzing sync needs - run manual sync'];
    }
  }

  /**
   * Initialize state tracking to prevent future context loss
   */
  async initializeMemorySystem() {
    console.log('🧠 Initializing application memory system...');
    
    // Initialize application state tracking
    await this.appState.initializeStateTracking();
    
    // Store current system understanding
    await this.appState.storeState('graph_database_system', {
      current_implementation: 'supabase_emergency_relationship_graph',
      table_used: 'analysis_results',
      status_types: ['relationship_context', 'interaction_history', 'application_state'],
      zep_replacement_reason: 'API reliability issues',
      hubspot_integration: 'direct_api_working',
      memory_strategy: 'supabase_application_state_table'
    }, 'system_memory');

    console.log('✅ Memory system initialized - context loss prevention active');
    return { initialized: true };
  }

  /**
   * Create repeatable sync schedule entry
   */
  async createSyncSchedule(schedule = '0 */6 * * *') { // Every 6 hours
    const scheduleConfig = {
      sync_schedule: schedule,
      sync_type: 'incremental',
      contact_limit: 50,
      include_deals: true,
      priority_threshold: 6.5,
      auto_vip_update: true,
      last_scheduled: new Date().toISOString()
    };

    await this.appState.storeState('hubspot_sync_schedule', scheduleConfig, 'automation');
    
    console.log(`⏰ HubSpot sync schedule configured: ${schedule}`);
    return { scheduled: true, config: scheduleConfig };
  }

  /**
   * Connection status check
   */
  isConnected() {
    return this.hubspot.isConnected() && this.graph.isConnected() && this.supabase.isConnected();
  }
}

// Singleton instance
let hubspotGraphSync = null;

function getHubSpotGraphSync() {
  if (!hubspotGraphSync) {
    hubspotGraphSync = new HubSpotGraphSync();
  }
  return hubspotGraphSync;
}

module.exports = { HubSpotGraphSync, getHubSpotGraphSync };