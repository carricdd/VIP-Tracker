/**
 * VIP Tracker - Application State Management
 * Tracks architectural decisions, configurations, and system state in Supabase
 * Prevents context loss and maintains development continuity
 */

const { getSupabaseClient } = require('./supabase-client');

class ApplicationState {
  constructor() {
    this.supabase = getSupabaseClient();
    this.stateTable = 'application_state';
    console.log('🧠 Application State Manager initialized');
  }

  /**
   * Store architectural decision or system state
   */
  async storeState(key, value, category = 'architecture', metadata = {}) {
    if (!this.supabase.isConnected()) {
      return { stored: false, error: 'Supabase not connected' };
    }

    try {
      const stateData = {
        state_key: key,
        state_value: typeof value === 'object' ? JSON.stringify(value) : value,
        category: category,
        metadata: {
          ...metadata,
          updated_at: new Date().toISOString(),
          version: metadata.version || '1.0'
        },
        created_at: new Date().toISOString()
      };

      // Use analysis_results table with special status for state tracking
      const analysisData = {
        total_contacts: 0,
        high_priority_count: 0,
        urgent_tasks_count: 0,
        status: 'application_state',
        top_priorities: [{
          name: key,
          email: `state@${category}`,
          score: 0,
          priority: category,
          last_interaction: new Date().toISOString(),
          state_data: stateData
        }]
      };

      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .insert([analysisData])
        .select();

      if (error) {
        console.log(`❌ Failed to store state ${key}: ${error.message}`);
        return { stored: false, error: error.message };
      }

      console.log(`✅ Stored application state: ${key} (${category})`);
      return { stored: true, data: data[0] };

    } catch (error) {
      console.log(`❌ State storage exception: ${error.message}`);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Get current application state
   */
  async getState(key, category = null) {
    if (!this.supabase.isConnected()) {
      return { state: null, error: 'Supabase not connected' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'application_state')
        .order('created_at', { ascending: false });

      if (error) {
        return { state: null, error: error.message };
      }

      // Find the most recent state for this key
      for (const record of data) {
        if (record.top_priorities && record.top_priorities.length > 0) {
          const stateRecord = record.top_priorities.find(p => 
            p.name === key && (!category || p.priority === category)
          );
          
          if (stateRecord && stateRecord.state_data) {
            const state = {
              key: stateRecord.state_data.state_key,
              value: stateRecord.state_data.state_value,
              category: stateRecord.state_data.category,
              metadata: stateRecord.state_data.metadata,
              last_updated: record.created_at
            };

            try {
              // Try to parse JSON if it's an object
              state.parsed_value = JSON.parse(state.value);
            } catch {
              state.parsed_value = state.value;
            }

            return { state };
          }
        }
      }

      return { state: null, error: 'State not found' };

    } catch (error) {
      return { state: null, error: error.message };
    }
  }

  /**
   * Store current system architecture
   */
  async recordArchitecture() {
    const architecture = {
      database: {
        primary: 'supabase',
        graph_replacement: 'supabase_relationship_graph',
        tables: ['analysis_results', 'vip_contacts', 'contact_interactions']
      },
      integrations: {
        email: 'ms365_mcp',
        crm: 'hubspot_direct_api', 
        graph: 'supabase_emergency_graph',
        tasks: 'clickup_direct_api',
        abandoned: ['zep_cloud']
      },
      key_decisions: [
        'Switched from Zep Cloud to Supabase graph due to API reliability',
        'Using MS365 MCP server for email (only working MCP)',
        'Direct API clients for HubSpot, ClickUp due to MCP limitations',
        'Emergency relationship graph in Supabase analysis_results table'
      ],
      data_flow: 'M365 Emails → Analysis → HubSpot Context → Supabase Graph → Widget'
    };

    return await this.storeState('current_architecture', architecture, 'architecture', {
      documented_date: new Date().toISOString(),
      version: '2.0_post_zep_removal'
    });
  }

  /**
   * Store integration capabilities
   */
  async recordIntegrationStatus() {
    const integrations = {
      working: {
        ms365: { method: 'MCP', status: 'active', capability: 'email_fetch' },
        hubspot: { method: 'direct_api', status: 'active', capability: 'crm_data' },
        supabase: { method: 'direct_client', status: 'active', capability: 'storage_graph' }
      },
      non_working: {
        zep: { method: 'direct_api', status: 'auth_failed', capability: 'knowledge_graph' },
        clickup: { method: 'direct_api', status: 'not_tested', capability: 'task_management' }
      },
      fallbacks: {
        graph_database: 'supabase_emergency_relationship_graph',
        knowledge_storage: 'analysis_results_table'
      }
    };

    return await this.storeState('integration_status', integrations, 'integrations');
  }

  /**
   * Get all application states by category
   */
  async getStatesByCategory(category) {
    if (!this.supabase.isConnected()) {
      return { states: [], error: 'Supabase not connected' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'application_state')
        .order('created_at', { ascending: false });

      if (error) {
        return { states: [], error: error.message };
      }

      const states = [];
      for (const record of data) {
        if (record.top_priorities && record.top_priorities.length > 0) {
          for (const p of record.top_priorities) {
            if (p.state_data && (!category || p.state_data.category === category)) {
              states.push({
                key: p.state_data.state_key,
                value: p.state_data.state_value,
                category: p.state_data.category,
                metadata: p.state_data.metadata,
                created_at: record.created_at
              });
            }
          }
        }
      }

      return { states };

    } catch (error) {
      return { states: [], error: error.message };
    }
  }

  /**
   * Initialize system state tracking
   */
  async initializeStateTracking() {
    console.log('🚀 Initializing application state tracking...');
    
    // Record current architecture decisions
    await this.recordArchitecture();
    await this.recordIntegrationStatus();
    
    // Store key system facts
    await this.storeState('graph_database_decision', 
      'Supabase emergency relationship graph replaces Zep Cloud', 
      'architecture_decision', 
      { 
        reason: 'Zep API reliability issues', 
        implementation: 'analysis_results table with status=relationship_context' 
      }
    );

    await this.storeState('hubspot_integration', 
      'HubSpot direct API working with full contact/deal access', 
      'integration_status', 
      { 
        api_key_status: 'active', 
        capabilities: ['contacts', 'deals', 'vip_scoring'] 
      }
    );

    console.log('✅ Application state tracking initialized');
    return { initialized: true };
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.supabase.isConnected();
  }
}

// Singleton instance
let applicationState = null;

function getApplicationState() {
  if (!applicationState) {
    applicationState = new ApplicationState();
  }
  return applicationState;
}

module.exports = { ApplicationState, getApplicationState };