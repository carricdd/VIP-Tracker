/**
 * VIP Tracker - MCP Connector with HTTP Fallbacks
 * Handles MCP server connections and fallback to HTTP APIs using direct clients
 */

const axios = require('axios');
const { getSupabaseClient } = require('../database/supabase-client');
const { getHubSpotClient } = require('../integrations/hubspot-client');
const { getClickUpClient } = require('../integrations/clickup-client');
const { getZepCloudClient } = require('../integrations/zep-cloud-client');
const { getRelationshipGraph } = require('../database/relationship-graph');

class MCPConnector {
  constructor() {
    this.mcpStatus = {
      ms365: true,    // ✅ Working via MCP
      supabase: false, // ❌ Use HTTP API
      zep: false,     // ❌ Use HTTP API
      hubspot: false, // ❌ Use HTTP API
      clickup: false  // ❌ Use HTTP API
    };
    
    // Initialize direct API clients
    this.clients = {
      supabase: getSupabaseClient(),
      hubspot: getHubSpotClient(),
      clickup: getClickUpClient(),
      zep: getZepCloudClient(),
      relationshipGraph: getRelationshipGraph() // Emergency Supabase-based graph
    };
    
    this.config = {
      supabase: {
        url: process.env.SUPABASE_URL,
        key: process.env.SUPABASE_ANON_KEY
      },
      zep: {
        apiKey: process.env.ZEP_API_KEY,
        baseUrl: 'https://api.getzep.com'
      }
    };
  }

  /**
   * Get emails using MCP MS365 server
   */
  async getEmails(filters = {}) {
    if (!this.mcpStatus.ms365) {
      throw new Error('MS365 MCP server not available');
    }

    console.log('  📧 Fetching emails via MS365 MCP server...');
    
    // This would be called by the Claude Code environment with MCP tools
    // For now, return structure that matches expected format
    return {
      method: 'mcp_call',
      server: 'ms365',
      tool: 'mcp__ms365__list-mail-messages',
      params: {
        top: filters.limit || 50,
        orderby: ['receivedDateTime desc'],
        select: ['subject', 'from', 'receivedDateTime', 'bodyPreview', 'importance']
      }
    };
  }

  /**
   * Store analysis using direct Supabase client (MCP not available)
   */
  async storeAnalysis(contactEmail, analysisData) {
    if (!this.clients.supabase.isConnected()) {
      console.log('  ⚠️  Supabase not configured, skipping storage');
      return { stored: false, reason: 'no_config' };
    }

    console.log('  💾 Storing analysis via Supabase direct client...');
    
    try {
      const result = await this.clients.supabase.storeAnalysis(contactEmail, analysisData);
      
      if (result.stored) {
        console.log('    ✅ Analysis stored in Supabase via direct client');
      } else {
        console.log(`    ❌ Supabase storage failed: ${result.error}`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ Supabase storage exception:`, error.message);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Store contact context using emergency Supabase relationship graph (Zep replacement)
   */
  async storeContactContext(contactEmail, contextData) {
    // Try Zep first, fallback to Supabase relationship graph
    if (this.clients.zep.isConnected()) {
      console.log('  🧠 Attempting Zep storage first...');
      try {
        const zepResult = await this.clients.zep.storeContactContext(contactEmail, contextData);
        if (zepResult.stored) {
          console.log('    ✅ Context stored in Zep via direct client');
          return zepResult;
        }
      } catch (error) {
        console.log(`    ⚠️  Zep failed, falling back to relationship graph: ${error.message}`);
      }
    }

    // Fallback to emergency Supabase relationship graph
    console.log('  🔗 Storing contact context via emergency Supabase relationship graph...');
    
    try {
      const result = await this.clients.relationshipGraph.storeContactContext(contactEmail, contextData);
      
      if (result.stored) {
        console.log('    ✅ Context stored in emergency relationship graph');
      } else {
        console.log(`    ❌ Relationship graph storage failed: ${result.error}`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ Relationship graph storage exception:`, error.message);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Retrieve contact context using emergency Supabase relationship graph (Zep replacement)
   */
  async getContactContext(contactEmail) {
    // Try Zep first, fallback to Supabase relationship graph
    if (this.clients.zep.isConnected()) {
      console.log(`  🔍 Attempting Zep retrieval for ${contactEmail}...`);
      try {
        const zepResult = await this.clients.zep.getContactContext(contactEmail);
        if (zepResult.context) {
          console.log(`    ✅ Retrieved context from Zep for ${contactEmail}`);
          return zepResult;
        }
      } catch (error) {
        console.log(`    ⚠️  Zep retrieval failed, trying relationship graph: ${error.message}`);
      }
    }

    // Fallback to emergency Supabase relationship graph
    console.log(`  🔗 Retrieving context for ${contactEmail} via emergency relationship graph...`);
    
    try {
      const result = await this.clients.relationshipGraph.getContactContext(contactEmail);
      
      if (result.context) {
        console.log(`    ✅ Retrieved context from relationship graph for ${contactEmail}`);
        return result;
      } else {
        console.log(`    ℹ️  No existing context for ${contactEmail}`);
        return { context: null, reason: 'not_found' };
      }

    } catch (error) {
      console.log(`    ❌ Relationship graph retrieval exception:`, error.message);
      return { context: null, error: error.message };
    }
  }

  /**
   * Query recent analysis results using direct Supabase client
   */
  async getRecentAnalysis(limit = 10) {
    if (!this.clients.supabase.isConnected()) {
      return { results: [], reason: 'no_config' };
    }

    try {
      const result = await this.clients.supabase.getRecentAnalysis(limit);
      return result;

    } catch (error) {
      console.log('❌ Failed to retrieve analysis history:', error.message);
      return { results: [], error: error.message };
    }
  }

  /**
   * Get server status summary
   */
  getStatus() {
    return {
      ms365: { 
        available: this.mcpStatus.ms365, 
        method: 'MCP',
        status: this.mcpStatus.ms365 ? '✅ Working' : '❌ Down'
      },
      supabase: { 
        available: this.clients.supabase.isConnected(),
        method: 'Direct Client',
        status: this.clients.supabase.isConnected() ? '✅ Direct API' : '❌ Not Configured'
      },
      hubspot: {
        available: this.clients.hubspot.isConnected(),
        method: 'Direct Client', 
        status: this.clients.hubspot.isConnected() ? '✅ Direct API' : '❌ No API Key'
      },
      clickup: {
        available: this.clients.clickup.isConnected(),
        method: 'Direct Client',
        status: this.clients.clickup.isConnected() ? '✅ Direct API' : '❌ No API Token'
      },
      zep: { 
        available: this.clients.zep.isConnected(),
        method: 'Direct Client', 
        status: this.clients.zep.isConnected() ? '✅ Direct API' : '❌ Not Configured'
      },
      relationshipGraph: {
        available: this.clients.relationshipGraph.isConnected(),
        method: 'Emergency Supabase Graph',
        status: this.clients.relationshipGraph.isConnected() ? '✅ Emergency Graph Active' : '❌ Not Available'
      }
    };
  }

  /**
   * Get all VIP contacts from relationship graph
   */
  async getAllVIPContacts() {
    console.log('  👑 Retrieving all VIP contacts from relationship graph...');
    
    try {
      const result = await this.clients.relationshipGraph.getAllVIPContacts();
      
      if (result.contacts?.length) {
        console.log(`    ✅ Retrieved ${result.contacts.length} VIP contacts`);
      } else {
        console.log(`    ℹ️  No VIP contacts found`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ VIP contacts retrieval exception:`, error.message);
      return { contacts: [], error: error.message };
    }
  }

  /**
   * Get relationship statistics from the graph
   */
  async getRelationshipStats() {
    console.log('  📊 Retrieving relationship statistics...');
    
    try {
      const result = await this.clients.relationshipGraph.getRelationshipStats();
      
      if (result.stats) {
        console.log(`    ✅ Retrieved relationship statistics`);
        console.log(`       Total contacts: ${result.stats.total_contacts}`);
        console.log(`       High priority: ${result.stats.high_priority_contacts}`);
      } else {
        console.log(`    ℹ️  No statistics available`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ Stats retrieval exception:`, error.message);
      return { stats: null, error: error.message };
    }
  }

  /**
   * Get HubSpot contact data for VIP scoring
   */
  async getHubSpotContact(email) {
    if (!this.clients.hubspot.isConnected()) {
      return { contact: null, reason: 'no_config' };
    }

    console.log(`  🏢 Retrieving HubSpot data for ${email}...`);
    
    try {
      const result = await this.clients.hubspot.findContactByEmail(email);
      
      if (result.contact) {
        console.log(`    ✅ Found HubSpot contact: ${result.contact.name} (Score: ${result.contact.vipPotential})`);
      } else {
        console.log(`    ℹ️  No HubSpot contact found for ${email}`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ HubSpot lookup exception:`, error.message);
      return { contact: null, error: error.message };
    }
  }

  /**
   * Get ClickUp tasks related to a contact
   */
  async getClickUpTasks(searchQuery) {
    if (!this.clients.clickup.isConnected()) {
      return { tasks: [], reason: 'no_config' };
    }

    console.log(`  📋 Searching ClickUp tasks for: ${searchQuery}...`);
    
    try {
      const teamsResult = await this.clients.clickup.getTeams();
      if (!teamsResult.teams?.length) {
        return { tasks: [], reason: 'no_teams' };
      }

      const team = teamsResult.teams[0];
      const result = await this.clients.clickup.searchTasks(team.id, searchQuery);
      
      if (result.tasks?.length) {
        console.log(`    ✅ Found ${result.tasks.length} related tasks`);
      } else {
        console.log(`    ℹ️  No related tasks found`);
      }
      
      return result;

    } catch (error) {
      console.log(`    ❌ ClickUp search exception:`, error.message);
      return { tasks: [], error: error.message };
    }
  }
}

module.exports = { MCPConnector };