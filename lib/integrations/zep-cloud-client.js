/**
 * VIP Tracker - Zep Cloud Direct API Client
 * Direct API integration for knowledge graph and context storage
 */

const axios = require('axios');

class ZepCloudClient {
  constructor() {
    this.apiKey = process.env.ZEP_API_KEY;
    this.projectId = process.env.ZEP_PROJECT_ID || 'default-project';
    this.baseURL = 'https://api.getzep.com/api/v2';
    
    if (!this.apiKey || !this.projectId) {
      console.log('⚠️  Zep Cloud credentials not found in environment');
      this.client = null;
      return;
    }

    try {
      this.client = axios.create({
        baseURL: this.baseURL,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      });
      console.log('✅ Zep Cloud API client initialized');
    } catch (error) {
      console.error('❌ Zep Cloud API client initialization failed:', error.message);
      this.client = null;
    }
  }

  /**
   * Test Zep Cloud API connection
   */
  async testConnection() {
    if (!this.client) {
      return { connected: false, error: 'Client not initialized - missing credentials' };
    }

    try {
      // Test with project info endpoint
      const response = await this.client.get(`/projects/${this.projectId}`);
      
      console.log('✅ Zep Cloud API connection successful');
      return { 
        connected: true, 
        project: {
          id: response.data?.id,
          name: response.data?.name,
          description: response.data?.description
        }
      };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ Zep Cloud API connection test failed:', errorMsg);
      return { connected: false, error: errorMsg };
    }
  }

  /**
   * Create or update a user session for VIP contact
   */
  async createContactSession(contactEmail, metadata = {}) {
    if (!this.client) {
      return { session: null, error: 'Client not initialized' };
    }

    try {
      const sessionData = {
        session_id: `vip_contact_${contactEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
        user_id: contactEmail,
        metadata: {
          contact_email: contactEmail,
          context_type: 'vip_contact',
          created_at: new Date().toISOString(),
          ...metadata
        }
      };

      const response = await this.client.post(`/projects/${this.projectId}/sessions`, sessionData);
      
      console.log(`✅ Created Zep session for ${contactEmail}`);
      return { session: response.data };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to create session for ${contactEmail}:`, errorMsg);
      return { session: null, error: errorMsg };
    }
  }

  /**
   * Add VIP analysis context to knowledge graph
   */
  async storeContactContext(contactEmail, analysisData) {
    if (!this.client) {
      return { stored: false, error: 'Client not initialized' };
    }

    try {
      const sessionId = `vip_contact_${contactEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;
      
      // First ensure session exists
      await this.createContactSession(contactEmail, {
        priority_score: analysisData.priority_score,
        relationship_strength: analysisData.relationship_strength,
        business_context: analysisData.business_context
      });

      // Add memory with the analysis context
      const memory = {
        messages: [{
          role: 'user',
          content: `VIP Analysis Update for ${contactEmail}`,
          metadata: {
            type: 'vip_analysis',
            timestamp: new Date().toISOString(),
            priority_score: analysisData.priority_score,
            relationship_strength: analysisData.relationship_strength,
            business_context: analysisData.business_context,
            communication_style: analysisData.communication_style,
            patterns_detected: analysisData.patterns_detected || [],
            updated_at: analysisData.updated_at
          }
        }]
      };

      const response = await this.client.post(
        `/projects/${this.projectId}/sessions/${sessionId}/memories`,
        memory
      );

      console.log(`✅ Stored context for ${contactEmail} in Zep knowledge graph`);
      return { stored: true, data: response.data };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to store context for ${contactEmail}:`, errorMsg);
      return { stored: false, error: errorMsg };
    }
  }

  /**
   * Get contact context from knowledge graph
   */
  async getContactContext(contactEmail) {
    if (!this.client) {
      return { context: null, error: 'Client not initialized' };
    }

    try {
      const sessionId = `vip_contact_${contactEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;
      
      // Get session memories
      const response = await this.client.get(
        `/projects/${this.projectId}/sessions/${sessionId}/memories`
      );

      if (!response.data?.memories?.length) {
        return { context: null, error: 'No context found' };
      }

      // Extract the most recent VIP analysis
      const memories = response.data.memories;
      const vipAnalysis = memories
        .filter(m => m.metadata?.type === 'vip_analysis')
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

      if (!vipAnalysis) {
        return { context: null, error: 'No VIP analysis found' };
      }

      const context = {
        relationship_strength: vipAnalysis.metadata.relationship_strength,
        business_context: vipAnalysis.metadata.business_context,
        base_priority: vipAnalysis.metadata.priority_score,
        communication_style: vipAnalysis.metadata.communication_style,
        patterns_detected: vipAnalysis.metadata.patterns_detected || [],
        last_updated: vipAnalysis.metadata.updated_at,
        memory_count: memories.length
      };

      return { context };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to get context for ${contactEmail}:`, errorMsg);
      return { context: null, error: errorMsg };
    }
  }

  /**
   * Search across all VIP contacts in knowledge graph
   */
  async searchVIPContacts(query, limit = 10) {
    if (!this.client) {
      return { results: [], error: 'Client not initialized' };
    }

    try {
      const searchParams = {
        text: query,
        metadata: {
          context_type: 'vip_contact'
        },
        limit
      };

      const response = await this.client.post(
        `/projects/${this.projectId}/search/memories`,
        searchParams
      );

      const results = response.data?.memories?.map(memory => ({
        contact_email: memory.metadata?.contact_email,
        priority_score: memory.metadata?.priority_score,
        relationship_strength: memory.metadata?.relationship_strength,
        business_context: memory.metadata?.business_context,
        relevance_score: memory.score,
        last_updated: memory.created_at
      })) || [];

      return { results };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ VIP contact search failed:`, errorMsg);
      return { results: [], error: errorMsg };
    }
  }

  /**
   * Get all VIP contact sessions
   */
  async getAllVIPSessions() {
    if (!this.client) {
      return { sessions: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/projects/${this.projectId}/sessions`);
      
      const vipSessions = response.data?.sessions?.filter(session => 
        session.metadata?.context_type === 'vip_contact'
      ).map(session => ({
        session_id: session.session_id,
        contact_email: session.metadata?.contact_email,
        priority_score: session.metadata?.priority_score,
        relationship_strength: session.metadata?.relationship_strength,
        created_at: session.created_at,
        updated_at: session.updated_at
      })) || [];

      return { sessions: vipSessions };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ Failed to get VIP sessions:', errorMsg);
      return { sessions: [], error: errorMsg };
    }
  }

  /**
   * Update contact priority in knowledge graph
   */
  async updateContactPriority(contactEmail, newPriority, reasoning = '') {
    if (!this.client) {
      return { updated: false, error: 'Client not initialized' };
    }

    try {
      const sessionId = `vip_contact_${contactEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;
      
      // Add priority update memory
      const memory = {
        messages: [{
          role: 'system',
          content: `Priority updated for ${contactEmail}: ${newPriority}/10. Reasoning: ${reasoning}`,
          metadata: {
            type: 'priority_update',
            timestamp: new Date().toISOString(),
            old_priority: 'unknown',
            new_priority: newPriority,
            reasoning: reasoning
          }
        }]
      };

      const response = await this.client.post(
        `/projects/${this.projectId}/sessions/${sessionId}/memories`,
        memory
      );

      console.log(`✅ Updated priority for ${contactEmail} to ${newPriority}`);
      return { updated: true, data: response.data };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to update priority for ${contactEmail}:`, errorMsg);
      return { updated: false, error: errorMsg };
    }
  }

  /**
   * Get knowledge graph statistics
   */
  async getGraphStats() {
    if (!this.client) {
      return { stats: null, error: 'Client not initialized' };
    }

    try {
      const [projectResponse, sessionsResponse] = await Promise.all([
        this.client.get(`/projects/${this.projectId}`),
        this.client.get(`/projects/${this.projectId}/sessions`)
      ]);

      const vipSessions = sessionsResponse.data?.sessions?.filter(s => 
        s.metadata?.context_type === 'vip_contact'
      ) || [];

      const stats = {
        project_name: projectResponse.data?.name,
        total_sessions: sessionsResponse.data?.sessions?.length || 0,
        vip_contact_sessions: vipSessions.length,
        avg_priority: vipSessions.length > 0 ? 
          (vipSessions.reduce((sum, s) => sum + (s.metadata?.priority_score || 5), 0) / vipSessions.length).toFixed(1) : 0,
        relationship_breakdown: this.analyzeRelationships(vipSessions)
      };

      return { stats };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ Failed to get graph stats:', errorMsg);
      return { stats: null, error: errorMsg };
    }
  }

  /**
   * Analyze relationship strength distribution
   */
  analyzeRelationships(sessions) {
    const breakdown = { strong: 0, developing: 0, weak: 0, unknown: 0 };
    
    sessions.forEach(session => {
      const strength = session.metadata?.relationship_strength || 'unknown';
      if (breakdown.hasOwnProperty(strength)) {
        breakdown[strength]++;
      } else {
        breakdown.unknown++;
      }
    });

    return breakdown;
  }

  /**
   * Get connection status
   */
  isConnected() {
    return !!this.client;
  }

  /**
   * Get project information
   */
  async getProjectInfo() {
    if (!this.client) {
      return { project: null, error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/projects/${this.projectId}`);
      return { project: response.data };

    } catch (error) {
      return { project: null, error: error.message };
    }
  }
}

// Singleton instance
let zepCloudClient = null;

function getZepCloudClient() {
  if (!zepCloudClient) {
    zepCloudClient = new ZepCloudClient();
  }
  return zepCloudClient;
}

module.exports = { ZepCloudClient, getZepCloudClient };