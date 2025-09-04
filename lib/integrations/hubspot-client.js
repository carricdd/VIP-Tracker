/**
 * VIP Tracker - HubSpot Direct API Client
 * Direct API integration for CRM data and deal pipeline access
 */

const axios = require('axios');

class HubSpotClient {
  constructor() {
    this.apiKey = process.env.HUBSPOT_API_KEY;
    this.baseURL = 'https://api.hubapi.com';
    
    if (!this.apiKey) {
      console.log('⚠️  HubSpot API key not found in environment');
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
      console.log('✅ HubSpot API client initialized');
    } catch (error) {
      console.error('❌ HubSpot API client initialization failed:', error.message);
      this.client = null;
    }
  }

  /**
   * Test HubSpot API connection
   */
  async testConnection() {
    if (!this.client) {
      return { connected: false, error: 'Client not initialized - missing API key' };
    }

    try {
      // Test with working contacts endpoint
      const response = await this.client.get('/contacts/v1/lists/all/contacts/all', {
        params: { count: 1 }
      });
      
      console.log('✅ HubSpot API connection successful');
      return { 
        connected: true, 
        contactCount: response.data?.contacts?.length || 0,
        portalId: response.data?.['portal-id'] || 'unknown'
      };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ HubSpot API connection test failed:', errorMsg);
      return { connected: false, error: errorMsg };
    }
  }

  /**
   * Get HubSpot contacts with VIP scoring potential
   */
  async getContacts(limit = 50) {
    if (!this.client) {
      return { contacts: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get('/contacts/v1/lists/all/contacts/all', {
        params: {
          count: limit,
          property: ['email', 'firstname', 'lastname', 'company', 'jobtitle', 'hs_lead_status', 'hubscore']
        }
      });

      const contacts = response.data.contacts?.map(contact => {
        // Extract email from identity-profiles
        let email = null;
        if (contact['identity-profiles']) {
          for (const profile of contact['identity-profiles']) {
            if (profile.identities) {
              const emailIdentity = profile.identities.find(id => id.type === 'EMAIL');
              if (emailIdentity) {
                email = emailIdentity.value;
                break;
              }
            }
          }
        }

        return {
          id: contact.vid,
          email: email,
          name: `${contact.properties?.firstname?.value || ''} ${contact.properties?.lastname?.value || ''}`.trim(),
          company: contact.properties?.company?.value,
          title: contact.properties?.jobtitle?.value,
          leadStatus: contact.properties?.hs_lead_status?.value,
          hubScore: contact.properties?.hubscore?.value,
          createdDate: contact.properties?.createdate?.value,
          vipPotential: this.calculateVIPPotential(contact.properties)
        };
      }).filter(c => c.email) || []; // Filter out contacts without email

      console.log(`✅ Retrieved ${contacts.length} HubSpot contacts`);
      return { contacts };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ HubSpot contacts retrieval failed:', errorMsg);
      return { contacts: [], error: errorMsg };
    }
  }

  /**
   * Get deals associated with a contact
   */
  async getContactDeals(contactId) {
    if (!this.client) {
      return { deals: [], error: 'Client not initialized' };
    }

    try {
      // Use v1 API to get associated deals
      const response = await this.client.get(`/deals/v1/deal/associated/contact/${contactId}/paged`);
      
      if (!response.data.deals?.length) {
        return { deals: [] };
      }

      const dealIds = response.data.deals.map(d => d.dealId);
      
      // Get detailed deal information for each deal
      const detailedDeals = [];
      for (const dealId of dealIds) {
        try {
          const dealResponse = await this.client.get(`/deals/v1/deal/${dealId}`, {
            params: {
              property: ['dealname', 'amount', 'dealstage', 'closedate', 'pipeline', 'dealtype']
            }
          });
          
          const deal = dealResponse.data;
          detailedDeals.push({
            id: deal.dealId,
            name: deal.properties?.dealname?.value || 'Unnamed Deal',
            amount: parseFloat(deal.properties?.amount?.value) || 0,
            stage: deal.properties?.dealstage?.value || 'unknown',
            closeDate: deal.properties?.closedate?.value,
            pipeline: deal.properties?.pipeline?.value || 'default',
            dealType: deal.properties?.dealtype?.value
          });
          
        } catch (dealDetailError) {
          console.log(`    ⚠️  Failed to get details for deal ${dealId}: ${dealDetailError.message}`);
        }
      }

      console.log(`✅ Retrieved ${detailedDeals.length} detailed deals for contact ${contactId}`);
      return { deals: detailedDeals };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to get deals for contact ${contactId}:`, errorMsg);
      return { deals: [], error: errorMsg };
    }
  }

  /**
   * Search contacts by email
   */
  async findContactByEmail(email) {
    if (!this.client) {
      return { contact: null, error: 'Client not initialized' };
    }

    try {
      const response = await this.client.post('/crm/v3/objects/contacts/search', {
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: 'EQ',
            value: email
          }]
        }],
        properties: [
          'email', 'firstname', 'lastname', 'company', 'jobtitle', 
          'hs_lead_status', 'hubscore', 'createdate', 'lastmodifieddate'
        ]
      });

      const contact = response.data.results?.[0];
      if (!contact) {
        return { contact: null };
      }

      const contactData = {
        id: contact.id,
        email: contact.properties.email,
        name: `${contact.properties.firstname || ''} ${contact.properties.lastname || ''}`.trim(),
        company: contact.properties.company,
        title: contact.properties.jobtitle,
        leadStatus: contact.properties.hs_lead_status,
        hubScore: contact.properties.hubscore,
        createdDate: contact.properties.createdate,
        lastModified: contact.properties.lastmodifieddate,
        vipPotential: this.calculateVIPPotential(contact.properties)
      };

      // Also get associated deals
      const dealsResult = await this.getContactDeals(contact.id);
      contactData.deals = dealsResult.deals || [];
      contactData.dealValue = contactData.deals.reduce((sum, deal) => sum + (parseFloat(deal.amount) || 0), 0);

      return { contact: contactData };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to find contact by email ${email}:`, errorMsg);
      return { contact: null, error: errorMsg };
    }
  }

  /**
   * Calculate VIP potential based on HubSpot data
   */
  calculateVIPPotential(properties) {
    let score = 5.0; // Base score

    // HubScore influence (v1 API format)
    const hubScore = parseInt(properties?.hubscore?.value) || 0;
    if (hubScore > 80) score += 2.0;
    else if (hubScore > 60) score += 1.5;
    else if (hubScore > 40) score += 1.0;
    else if (hubScore > 20) score += 0.5;

    // Lead status influence (v1 API format)
    const leadStatus = properties?.hs_lead_status?.value;
    if (leadStatus === 'customer') score += 3.0;
    else if (leadStatus === 'opportunity') score += 2.0;
    else if (leadStatus === 'qualified') score += 1.5;
    else if (leadStatus === 'new') score += 0.5;

    // Company influence (v1 API format)
    if (properties?.company?.value) score += 0.5;

    // Job title influence (executive roles) (v1 API format)
    const title = (properties?.jobtitle?.value || '').toLowerCase();
    if (title.includes('ceo') || title.includes('president') || title.includes('founder')) {
      score += 2.0;
    } else if (title.includes('vp') || title.includes('director') || title.includes('manager')) {
      score += 1.0;
    }

    return Math.min(10.0, Math.round(score * 10) / 10);
  }

  /**
   * Get recent activity for a contact
   */
  async getContactActivity(contactId, limit = 10) {
    if (!this.client) {
      return { activities: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/crm/v3/objects/contacts/${contactId}/associations/activities`, {
        params: { limit }
      });

      const activities = response.data.results?.map(activity => ({
        id: activity.id,
        type: activity.type,
        timestamp: activity.timestamp,
        details: activity.properties
      })) || [];

      return { activities };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error(`❌ Failed to get activity for contact ${contactId}:`, errorMsg);
      return { activities: [], error: errorMsg };
    }
  }

  /**
   * Get deal pipeline summary
   */
  async getDealPipelineSummary() {
    if (!this.client) {
      return { summary: null, error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get('/crm/v3/objects/deals', {
        params: {
          limit: 100,
          properties: 'dealname,amount,dealstage,closedate,pipeline'
        }
      });

      const deals = response.data.results || [];
      const summary = {
        totalDeals: deals.length,
        totalValue: deals.reduce((sum, deal) => sum + (parseFloat(deal.properties.amount) || 0), 0),
        stageBreakdown: {},
        avgDealSize: 0
      };

      // Group by stage
      deals.forEach(deal => {
        const stage = deal.properties.dealstage || 'unknown';
        if (!summary.stageBreakdown[stage]) {
          summary.stageBreakdown[stage] = { count: 0, value: 0 };
        }
        summary.stageBreakdown[stage].count++;
        summary.stageBreakdown[stage].value += parseFloat(deal.properties.amount) || 0;
      });

      summary.avgDealSize = deals.length > 0 ? summary.totalValue / deals.length : 0;

      return { summary };

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      console.error('❌ Failed to get deal pipeline summary:', errorMsg);
      return { summary: null, error: errorMsg };
    }
  }

  /**
   * Get connection status
   */
  isConnected() {
    return !!this.client;
  }

  /**
   * Get API usage stats
   */
  async getUsageStats() {
    if (!this.client) {
      return { stats: null, error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get('/account-info/v3/api-usage');
      return {
        stats: {
          currentUsage: response.data.currentUsage,
          maxUsage: response.data.maxUsage,
          usagePercent: Math.round((response.data.currentUsage / response.data.maxUsage) * 100),
          portalId: response.data.portalId
        }
      };

    } catch (error) {
      return { stats: null, error: error.message };
    }
  }
}

// Singleton instance
let hubspotClient = null;

function getHubSpotClient() {
  if (!hubspotClient) {
    hubspotClient = new HubSpotClient();
  }
  return hubspotClient;
}

module.exports = { HubSpotClient, getHubSpotClient };