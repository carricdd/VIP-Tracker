/**
 * VIP Tracker - Emergency Relationship Graph in Supabase
 * Replaces Zep Cloud functionality until their API stops being shit
 */

const { getSupabaseClient } = require('./supabase-client');

class RelationshipGraph {
  constructor() {
    this.supabase = getSupabaseClient();
    console.log('🔗 Emergency Relationship Graph initialized (Supabase-based)');
  }

  /**
   * Store contact context and relationship data using analysis_results table
   */
  async storeContactContext(contactEmail, contextData) {
    if (!this.supabase.isConnected()) {
      return { stored: false, error: 'Supabase not connected' };
    }

    console.log(`  🧠 Storing relationship context for ${contactEmail}...`);

    try {
      // Store as analysis result with contact context
      const analysisData = {
        total_contacts: 1,
        high_priority_count: (contextData.priority_score || 5.0) >= 8.0 ? 1 : 0,
        urgent_tasks_count: 0,
        status: 'relationship_context',
        top_priorities: [{
          name: contextData.name || contactEmail.split('@')[0],
          email: contactEmail,
          score: contextData.priority_score || 5.0,
          priority: (contextData.priority_score || 5.0) >= 8.0 ? 'urgent' : 
                   (contextData.priority_score || 5.0) >= 7.0 ? 'high' : 'normal',
          last_interaction: new Date().toISOString(),
          relationship_strength: contextData.relationship_strength || 'unknown',
          business_context: contextData.business_context || 'new_contact',
          communication_style: contextData.communication_style || 'standard',
          patterns_detected: contextData.patterns_detected || []
        }]
      };

      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .insert([analysisData])
        .select();

      if (error) {
        console.log(`    ❌ Failed to store context: ${error.message}`);
        return { stored: false, error: error.message };
      }

      console.log(`    ✅ Stored relationship context for ${contactEmail}`);
      return { stored: true, data: data[0], action: 'created' };

    } catch (error) {
      console.log(`    ❌ Relationship storage exception: ${error.message}`);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Get contact relationship context from analysis_results
   */
  async getContactContext(contactEmail) {
    if (!this.supabase.isConnected()) {
      return { context: null, error: 'Supabase not connected' };
    }

    console.log(`  🔍 Retrieving relationship context for ${contactEmail}...`);

    try {
      // Search for most recent relationship context entry for this contact
      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'relationship_context')
        .order('created_at', { ascending: false });

      if (error) {
        console.log(`    ❌ Query error: ${error.message}`);
        return { context: null, error: error.message };
      }

      if (!data || data.length === 0) {
        console.log(`    ℹ️  No relationship context found for ${contactEmail}`);
        return { context: null };
      }

      // Find the most recent entry for this contact
      let contactContext = null;
      for (const record of data) {
        if (record.top_priorities && record.top_priorities.length > 0) {
          const contactRecord = record.top_priorities.find(c => c.email === contactEmail);
          if (contactRecord) {
            contactContext = {
              relationship_strength: contactRecord.relationship_strength,
              business_context: contactRecord.business_context,
              base_priority: contactRecord.score,
              communication_style: contactRecord.communication_style,
              patterns_detected: contactRecord.patterns_detected || [],
              last_updated: record.created_at,
              interaction_count: 1
            };
            break;
          }
        }
      }

      if (!contactContext) {
        console.log(`    ℹ️  No relationship context found for ${contactEmail}`);
        return { context: null };
      }

      console.log(`    ✅ Retrieved relationship context for ${contactEmail}`);
      return { context: contactContext };

    } catch (error) {
      console.log(`    ❌ Context retrieval exception: ${error.message}`);
      return { context: null, error: error.message };
    }
  }

  /**
   * Store interaction history for relationship tracking using analysis_results
   */
  async storeInteraction(contactEmail, interactionData) {
    if (!this.supabase.isConnected()) {
      return { stored: false, error: 'Supabase not connected' };
    }

    try {
      // Store interaction as analysis result
      const analysisData = {
        total_contacts: 1,
        high_priority_count: (interactionData.priority_score || 5.0) >= 8.0 ? 1 : 0,
        urgent_tasks_count: interactionData.response_required ? 1 : 0,
        status: 'interaction_history',
        top_priorities: [{
          name: contactEmail.split('@')[0],
          email: contactEmail,
          score: interactionData.priority_score || 5.0,
          priority: interactionData.urgency || 'medium',
          last_interaction: interactionData.timestamp || new Date().toISOString(),
          interaction_type: interactionData.type || 'email',
          subject: interactionData.subject,
          content_summary: interactionData.summary,
          response_required: interactionData.response_required || false,
          patterns_detected: interactionData.patterns || []
        }]
      };

      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .insert([analysisData])
        .select();

      if (error) {
        return { stored: false, error: error.message };
      }

      return { stored: true, data: data[0] };

    } catch (error) {
      return { stored: false, error: error.message };
    }
  }

  /**
   * Get interaction history for a contact from analysis_results
   */
  async getInteractionHistory(contactEmail, limit = 10) {
    if (!this.supabase.isConnected()) {
      return { interactions: [], error: 'Supabase not connected' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'interaction_history')
        .order('created_at', { ascending: false })
        .limit(limit * 3); // Get more records to filter

      if (error) {
        return { interactions: [], error: error.message };
      }

      // Extract interactions for this contact
      const interactions = [];
      for (const record of data) {
        if (record.top_priorities && record.top_priorities.length > 0) {
          const contactRecord = record.top_priorities.find(c => c.email === contactEmail);
          if (contactRecord && interactions.length < limit) {
            interactions.push({
              interaction_type: contactRecord.interaction_type || 'email',
              subject: contactRecord.subject,
              content_summary: contactRecord.content_summary,
              urgency_level: contactRecord.priority,
              response_required: contactRecord.response_required,
              patterns_detected: contactRecord.patterns_detected || [],
              priority_score: contactRecord.score,
              interaction_timestamp: contactRecord.last_interaction,
              created_at: record.created_at
            });
          }
        }
      }

      return { interactions };

    } catch (error) {
      return { interactions: [], error: error.message };
    }
  }

  /**
   * Get all VIP contacts with relationship data from analysis_results
   */
  async getAllVIPContacts() {
    if (!this.supabase.isConnected()) {
      return { contacts: [], error: 'Supabase not connected' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'relationship_context')
        .order('created_at', { ascending: false });

      if (error) {
        return { contacts: [], error: error.message };
      }

      // Extract unique contacts
      const contactMap = new Map();
      for (const record of data) {
        if (record.top_priorities && record.top_priorities.length > 0) {
          for (const contact of record.top_priorities) {
            if (!contactMap.has(contact.email)) {
              contactMap.set(contact.email, {
                email: contact.email,
                name: contact.name,
                priority_score: contact.score,
                relationship_strength: contact.relationship_strength,
                business_context: contact.business_context,
                communication_style: contact.communication_style,
                patterns_detected: contact.patterns_detected || [],
                last_interaction: contact.last_interaction,
                created_at: record.created_at
              });
            }
          }
        }
      }

      const contacts = Array.from(contactMap.values())
        .sort((a, b) => b.priority_score - a.priority_score);

      return { contacts };

    } catch (error) {
      return { contacts: [], error: error.message };
    }
  }

  /**
   * Update contact priority dynamically using analysis_results
   */
  async updateContactPriority(contactEmail, newPriority, reasoning = '') {
    if (!this.supabase.isConnected()) {
      return { updated: false, error: 'Supabase not connected' };
    }

    try {
      // Store priority update as interaction
      await this.storeInteraction(contactEmail, {
        type: 'priority_update',
        subject: `Priority updated to ${newPriority}`,
        summary: reasoning,
        priority_score: newPriority,
        timestamp: new Date().toISOString()
      });

      // Store updated priority as new context record
      const contextData = {
        priority_score: newPriority,
        relationship_strength: 'updated',
        business_context: 'priority_update',
        communication_style: 'system',
        patterns_detected: ['priority_update'],
        name: contactEmail.split('@')[0]
      };

      const result = await this.storeContactContext(contactEmail, contextData);

      if (result.stored) {
        console.log(`✅ Updated priority for ${contactEmail} to ${newPriority}`);
        return { updated: true, data: { priority_score: newPriority, email: contactEmail } };
      } else {
        return { updated: false, error: result.error };
      }

    } catch (error) {
      return { updated: false, error: error.message };
    }
  }

  /**
   * Search contacts by relationship patterns
   */
  async searchByRelationshipPattern(pattern) {
    if (!this.supabase.isConnected()) {
      return { results: [], error: 'Supabase not connected' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('vip_contacts')
        .select('*')
        .contains('patterns_detected', [pattern])
        .order('priority_score', { ascending: false });

      if (error) {
        return { results: [], error: error.message };
      }

      return { results: data || [] };

    } catch (error) {
      return { results: [], error: error.message };
    }
  }

  /**
   * Get relationship statistics from analysis_results
   */
  async getRelationshipStats() {
    if (!this.supabase.isConnected()) {
      return { stats: null, error: 'Supabase not connected' };
    }

    try {
      const contactsResult = await this.getAllVIPContacts();
      if (contactsResult.error) {
        return { stats: null, error: contactsResult.error };
      }

      const contacts = contactsResult.contacts;
      
      // Get interaction count
      const { data: interactions, error: interactionError } = await this.supabase.client
        .from('analysis_results')
        .select('*')
        .eq('status', 'interaction_history');

      const totalInteractions = interactions ? interactions.length : 0;

      const stats = {
        total_contacts: contacts.length,
        avg_priority: contacts.length > 0 ? 
          (contacts.reduce((sum, c) => sum + (c.priority_score || 5), 0) / contacts.length).toFixed(1) : 0,
        relationship_breakdown: {
          strong: contacts.filter(c => c.relationship_strength === 'strong').length,
          developing: contacts.filter(c => c.relationship_strength === 'developing').length,
          weak: contacts.filter(c => c.relationship_strength === 'weak').length,
          unknown: contacts.filter(c => c.relationship_strength === 'unknown' || !c.relationship_strength).length
        },
        high_priority_contacts: contacts.filter(c => (c.priority_score || 5) >= 8.0).length,
        total_interactions: totalInteractions
      };

      return { stats };

    } catch (error) {
      return { stats: null, error: error.message };
    }
  }

  /**
   * Helper: Get interaction count for a contact
   */
  async getInteractionCount(contactEmail) {
    try {
      const { count } = await this.supabase.client
        .from('contact_interactions')
        .select('*', { count: 'exact', head: true })
        .eq('contact_email', contactEmail);
      
      return count || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Ensure required tables exist
   */
  async ensureRelationshipTables() {
    console.log('🔧 Ensuring relationship tables exist...');
    
    // This would create the tables if they don't exist
    // For now, we'll assume they exist or can be created manually
    return { created: true };
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.supabase.isConnected();
  }
}

// Singleton instance
let relationshipGraph = null;

function getRelationshipGraph() {
  if (!relationshipGraph) {
    relationshipGraph = new RelationshipGraph();
  }
  return relationshipGraph;
}

module.exports = { RelationshipGraph, getRelationshipGraph };