/**
 * VIP Tracker - Supabase Database Client
 * Direct API integration for reliable database operations
 */

const { createClient } = require('@supabase/supabase-js');

class SupabaseClient {
  constructor() {
    this.supabaseUrl = process.env.SUPABASE_URL;
    this.supabaseKey = process.env.SUPABASE_ANON_KEY;
    
    if (!this.supabaseUrl || !this.supabaseKey) {
      console.log('⚠️  Supabase credentials not found in environment');
      this.client = null;
      return;
    }

    try {
      this.client = createClient(this.supabaseUrl, this.supabaseKey);
      console.log('✅ Supabase client initialized');
    } catch (error) {
      console.error('❌ Supabase client initialization failed:', error.message);
      this.client = null;
    }
  }

  /**
   * Test database connection
   */
  async testConnection() {
    if (!this.client) {
      return { connected: false, error: 'Client not initialized' };
    }

    try {
      // Simple test query
      const { data, error } = await this.client
        .from('analysis_results')
        .select('count', { count: 'exact', head: true });

      if (error) {
        console.log('🔧 Database connection test - table may not exist yet');
        return { connected: true, tableExists: false, error: error.message };
      }

      console.log('✅ Database connection successful');
      return { connected: true, tableExists: true, count: data };

    } catch (error) {
      console.error('❌ Database connection test failed:', error.message);
      return { connected: false, error: error.message };
    }
  }

  /**
   * Create analysis_results table if it doesn't exist
   */
  async ensureAnalysisTable() {
    if (!this.client) {
      return { created: false, error: 'Client not initialized' };
    }

    try {
      // Check if table exists first
      const { data: tables } = await this.client
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_name', 'analysis_results');

      if (tables && tables.length > 0) {
        console.log('✅ analysis_results table already exists');
        return { created: false, exists: true };
      }

      // Create the table with RLS enabled
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS analysis_results (
          id SERIAL PRIMARY KEY,
          created_at TIMESTAMP DEFAULT NOW(),
          contact_email TEXT NOT NULL,
          priority_score NUMERIC(3,1),
          patterns_detected JSONB DEFAULT '[]'::jsonb,
          relationship_strength TEXT,
          business_context TEXT,
          communication_style TEXT,
          action_required BOOLEAN DEFAULT false,
          analysis_data JSONB,
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Enable Row Level Security
        ALTER TABLE analysis_results ENABLE ROW LEVEL SECURITY;

        -- Create policy to allow all operations (adjust as needed)
        CREATE POLICY "Enable all operations for authenticated users" ON analysis_results
        FOR ALL TO authenticated USING (true) WITH CHECK (true);

        -- Create policy for anonymous users (if needed)
        CREATE POLICY "Enable read for anonymous users" ON analysis_results
        FOR SELECT TO anon USING (true);
      `;

      const { error } = await this.client.rpc('exec_sql', { sql: createTableSQL });
      
      if (error) {
        console.log('🔧 Table creation via RPC failed, trying alternative approach');
        return { created: false, error: error.message };
      }

      console.log('✅ analysis_results table created successfully');
      return { created: true };

    } catch (error) {
      console.error('❌ Table creation failed:', error.message);
      return { created: false, error: error.message };
    }
  }

  /**
   * Store VIP analysis results (matching existing schema)
   */
  async storeAnalysis(contactEmail, analysisData) {
    if (!this.client) {
      return { stored: false, error: 'Client not initialized' };
    }

    try {
      // Use existing schema structure
      const analysisRecord = {
        total_contacts: 1,
        high_priority_count: analysisData.priority?.calculated_priority >= 8.0 ? 1 : 0,
        urgent_tasks_count: (analysisData.actions?.immediate_actions || []).length,
        status: 'completed',
        top_priorities: [{
          name: contactEmail.split('@')[0],
          email: contactEmail,
          score: analysisData.priority?.calculated_priority || 5.0,
          priority: analysisData.priority?.calculated_priority >= 8.0 ? 'urgent' : 
                   analysisData.priority?.calculated_priority >= 7.0 ? 'high' : 'normal',
          last_interaction: 'just now'
        }],
        emails_analyzed: 1,
        resolved_conversations: analysisData.patterns?.patterns_detected?.includes('resolved') ? 1 : 0,
        urgent_emails: analysisData.priority?.calculated_priority >= 8.0 ? 1 : 0,
        action_required: (analysisData.actions?.immediate_actions || []).length > 0 ? 1 : 0
      };

      const { data, error } = await this.client
        .from('analysis_results')
        .insert([analysisRecord])
        .select();

      if (error) {
        console.error('❌ Analysis storage failed:', error.message);
        return { stored: false, error: error.message };
      }

      console.log(`✅ Analysis stored for ${contactEmail} (${analysisData.priority?.calculated_priority || 'N/A'} priority)`);
      return { stored: true, data: data[0], contact: contactEmail };

    } catch (error) {
      console.error('❌ Analysis storage exception:', error.message);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Get recent analysis results
   */
  async getRecentAnalysis(limit = 10) {
    if (!this.client) {
      return { results: [], error: 'Client not initialized' };
    }

    try {
      const { data, error } = await this.client
        .from('analysis_results')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ Failed to retrieve analysis:', error.message);
        return { results: [], error: error.message };
      }

      return { results: data || [] };

    } catch (error) {
      console.error('❌ Analysis retrieval exception:', error.message);
      return { results: [], error: error.message };
    }
  }

  /**
   * Get contact analysis history (search in top_priorities array)
   */
  async getContactHistory(contactEmail, limit = 5) {
    if (!this.client) {
      return { results: [], error: 'Client not initialized' };
    }

    try {
      // Since contacts are stored in top_priorities array, we need to search within it
      const { data, error } = await this.client
        .from('analysis_results')
        .select('*')
        .contains('top_priorities', [{ email: contactEmail }])
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error(`❌ Failed to retrieve history for ${contactEmail}:`, error.message);
        return { results: [], error: error.message };
      }

      // Extract relevant contact data from each result
      const contactHistory = data?.map(result => {
        const contactData = result.top_priorities?.find(p => p.email === contactEmail);
        return {
          ...result,
          contact_data: contactData
        };
      }) || [];

      return { results: contactHistory };

    } catch (error) {
      console.error(`❌ Contact history exception for ${contactEmail}:`, error.message);
      return { results: [], error: error.message };
    }
  }

  /**
   * Get analytics summary (using existing schema)
   */
  async getAnalyticsSummary() {
    if (!this.client) {
      return { summary: null, error: 'Client not initialized' };
    }

    try {
      // Get summary statistics from existing schema
      const { data, error } = await this.client
        .from('analysis_results')
        .select('*')
        .gte('created_at', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()); // Last 14 days

      if (error) {
        return { summary: null, error: error.message };
      }

      const summary = {
        total_analyses: data.length,
        high_priority_count: data.reduce((sum, r) => sum + (r.high_priority_count || 0), 0),
        action_required_count: data.reduce((sum, r) => sum + (r.action_required || 0), 0),
        urgent_emails: data.reduce((sum, r) => sum + (r.urgent_emails || 0), 0),
        emails_analyzed: data.reduce((sum, r) => sum + (r.emails_analyzed || 0), 0),
        resolved_conversations: data.reduce((sum, r) => sum + (r.resolved_conversations || 0), 0),
        avg_contacts: data.length > 0 ? (data.reduce((sum, r) => sum + (r.total_contacts || 0), 0) / data.length).toFixed(1) : 0,
        timespan: '14 days'
      };

      return { summary };

    } catch (error) {
      console.error('❌ Analytics summary exception:', error.message);
      return { summary: null, error: error.message };
    }
  }

  /**
   * Clean old analysis data
   */
  async cleanOldData(daysToKeep = 90) {
    if (!this.client) {
      return { cleaned: false, error: 'Client not initialized' };
    }

    try {
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      
      const { data, error } = await this.client
        .from('analysis_results')
        .delete()
        .lt('created_at', cutoffDate.toISOString());

      if (error) {
        console.error('❌ Data cleanup failed:', error.message);
        return { cleaned: false, error: error.message };
      }

      console.log(`✅ Cleaned analysis data older than ${daysToKeep} days`);
      return { cleaned: true, deletedCount: data?.length || 0 };

    } catch (error) {
      console.error('❌ Data cleanup exception:', error.message);
      return { cleaned: false, error: error.message };
    }
  }

  /**
   * Get connection status
   */
  isConnected() {
    return !!this.client;
  }

  /**
   * Get database stats
   */
  async getDatabaseStats() {
    if (!this.client) {
      return { stats: null, error: 'Client not initialized' };
    }

    try {
      const [totalResult, recentResult] = await Promise.all([
        this.client.from('analysis_results').select('*', { count: 'exact', head: true }),
        this.client.from('analysis_results')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      ]);

      return {
        stats: {
          total_records: totalResult.count || 0,
          recent_24h: recentResult.count || 0,
          connection_status: '✅ Connected'
        }
      };

    } catch (error) {
      return { stats: null, error: error.message };
    }
  }
}

// Singleton instance
let supabaseClient = null;

function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = new SupabaseClient();
  }
  return supabaseClient;
}

module.exports = { SupabaseClient, getSupabaseClient };