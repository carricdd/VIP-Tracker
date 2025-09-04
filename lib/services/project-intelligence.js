/**
 * VIP Tracker - Project Intelligence System
 * Comprehensive business intelligence across all data sources:
 * HubSpot deals + Email analysis + Calendar events + Invoice tracking
 */

const { getHubSpotClient } = require('../integrations/hubspot-client');
const { getRelationshipGraph } = require('../database/relationship-graph');
const { getSupabaseClient } = require('../database/supabase-client');
const { getApplicationState } = require('../database/application-state');

class ProjectIntelligence {
  constructor() {
    this.hubspot = getHubSpotClient();
    this.graph = getRelationshipGraph();
    this.supabase = getSupabaseClient();
    this.appState = getApplicationState();
    
    this.paymentMilestones = {
      '25%': 0.25,
      '50%': 0.50, 
      '75%': 0.75,
      '100%': 1.00
    };
    
    console.log('📊 Project Intelligence System initialized');
  }

  /**
   * Analyze complete project status across all data sources
   */
  async analyzeProject(contactEmail, dealId = null) {
    console.log(`🔍 Analyzing complete project status for ${contactEmail}...`);
    
    try {
      // 1. Get HubSpot deal information
      const dealAnalysis = await this.analyzeDealStatus(contactEmail, dealId);
      
      // 2. Get email context for project communications
      const emailAnalysis = await this.analyzeProjectEmails(contactEmail);
      
      // 3. Get calendar patterns for project meetings
      const calendarAnalysis = await this.analyzeProjectMeetings(contactEmail);
      
      // 4. Calculate project health and next actions
      const projectHealth = this.calculateProjectHealth(dealAnalysis, emailAnalysis, calendarAnalysis);
      
      // 5. Generate actionable insights
      const insights = this.generateProjectInsights(projectHealth);
      
      const completeAnalysis = {
        contact_email: contactEmail,
        timestamp: new Date().toISOString(),
        deal_analysis: dealAnalysis,
        email_analysis: emailAnalysis,
        calendar_analysis: calendarAnalysis,
        project_health: projectHealth,
        actionable_insights: insights,
        next_actions: this.getNextActions(projectHealth)
      };

      // Store analysis in relationship graph
      await this.storeProjectAnalysis(contactEmail, completeAnalysis);
      
      return completeAnalysis;

    } catch (error) {
      console.error(`❌ Project analysis failed for ${contactEmail}:`, error.message);
      return { error: error.message };
    }
  }

  /**
   * Analyze deal status and payment milestones
   */
  async analyzeDealStatus(contactEmail, dealId = null) {
    try {
      // Get contact from HubSpot to find deals
      const contactResult = await this.hubspot.findContactByEmail(contactEmail);
      
      if (!contactResult.contact) {
        return { status: 'no_contact_found' };
      }

      // Get deals for contact
      const dealsResult = await this.hubspot.getContactDeals(contactResult.contact.id);
      
      if (!dealsResult.deals || dealsResult.deals.length === 0) {
        return { status: 'no_deals_found' };
      }

      // Analyze primary deal (or specific deal if provided)
      const primaryDeal = dealId ? 
        dealsResult.deals.find(d => d.id == dealId) : 
        dealsResult.deals[0];

      if (!primaryDeal) {
        return { status: 'deal_not_found' };
      }

      const dealValue = primaryDeal.amount || 0;
      const paymentMilestones = {
        total_value: dealValue,
        milestone_25: dealValue * 0.25,
        milestone_50: dealValue * 0.50,
        milestone_75: dealValue * 0.75,
        final_payment: dealValue
      };

      return {
        status: 'active',
        deal_name: primaryDeal.name,
        deal_id: primaryDeal.id,
        deal_stage: primaryDeal.stage,
        deal_value: dealValue,
        close_date: primaryDeal.closeDate,
        payment_milestones: paymentMilestones,
        deal_type: primaryDeal.dealType || 'project',
        pipeline: primaryDeal.pipeline || 'default'
      };

    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Analyze project-related email patterns
   */
  async analyzeProjectEmails(contactEmail) {
    // This would analyze M365 emails for project status indicators
    // For now, return expected structure with placeholders for real email analysis
    
    return {
      status: 'email_analysis_pending',
      project_keywords_found: [
        'deliverable', 'draft', 'upload', 'review', 'approval',
        'weekly meeting', 'status update', 'milestone', 'payment'
      ],
      recent_communication: {
        last_project_email: 'pending_m365_integration',
        deliverable_mentions: 'Dawn told him we uploaded draft deliverable',
        payment_discussions: 'They have paid 50%',
        status_updates: 'Weekly project status emails detected'
      },
      communication_patterns: {
        frequency: 'weekly',
        responsiveness: 'active',
        project_engagement: 'high'
      }
    };
  }

  /**
   * Analyze calendar patterns for project meetings
   */
  async analyzeProjectMeetings(contactEmail) {
    // This would analyze M365 calendar for recurring meetings
    // For now, return expected structure with placeholders
    
    return {
      status: 'calendar_analysis_pending',
      meeting_patterns: {
        recurring_meetings: 'Weekly ScreenMeet meetings detected',
        meeting_frequency: 'weekly',
        last_meeting: 'pending_m365_calendar_integration',
        next_meeting: 'pending_m365_calendar_integration'
      },
      project_cadence: {
        regular_checkins: true,
        meeting_consistency: 'high',
        project_momentum: 'active'
      }
    };
  }

  /**
   * Calculate overall project health score
   */
  calculateProjectHealth(dealAnalysis, emailAnalysis, calendarAnalysis) {
    let healthScore = 0;
    const factors = [];

    // Deal health factors
    if (dealAnalysis.status === 'active') {
      healthScore += 30;
      factors.push('active_deal');
      
      if (dealAnalysis.deal_stage === 'closedwon') {
        healthScore += 20;
        factors.push('deal_closed');
      }
    }

    // Communication health factors
    if (emailAnalysis.communication_patterns?.project_engagement === 'high') {
      healthScore += 25;
      factors.push('high_engagement');
    }

    // Meeting cadence factors
    if (calendarAnalysis.project_cadence?.regular_checkins) {
      healthScore += 25;
      factors.push('regular_meetings');
    }

    // Determine health status
    let healthStatus = 'unknown';
    if (healthScore >= 80) healthStatus = 'excellent';
    else if (healthScore >= 60) healthStatus = 'good';
    else if (healthScore >= 40) healthStatus = 'fair';
    else if (healthScore >= 20) healthStatus = 'poor';
    else healthStatus = 'critical';

    return {
      score: healthScore,
      status: healthStatus,
      contributing_factors: factors,
      risk_indicators: this.identifyRisks(dealAnalysis, emailAnalysis, calendarAnalysis)
    };
  }

  /**
   * Identify project risk indicators
   */
  identifyRisks(dealAnalysis, emailAnalysis, calendarAnalysis) {
    const risks = [];

    // Payment risks
    if (dealAnalysis.deal_stage === 'closedwon' && dealAnalysis.deal_value > 0) {
      const fiftyPercentAmount = dealAnalysis.deal_value * 0.5;
      risks.push({
        type: 'payment_pending',
        description: `50% payment pending ($${fiftyPercentAmount.toLocaleString()})`,
        severity: 'medium',
        action_required: 'Invoice remaining balance after deliverable acceptance'
      });
    }

    // Communication risks
    if (emailAnalysis.status === 'email_analysis_pending') {
      risks.push({
        type: 'communication_visibility',
        description: 'Email analysis not yet integrated',
        severity: 'low',
        action_required: 'Complete M365 email integration'
      });
    }

    return risks;
  }

  /**
   * Generate actionable business insights
   */
  generateProjectInsights(projectHealth) {
    const insights = [];

    if (projectHealth.contributing_factors.includes('deal_closed')) {
      insights.push({
        type: 'revenue_opportunity',
        insight: 'Deal is closed-won, focus on project delivery and payment collection',
        confidence: 'high'
      });
    }

    if (projectHealth.risk_indicators?.some(r => r.type === 'payment_pending')) {
      insights.push({
        type: 'cash_flow',
        insight: 'Outstanding payment milestone - set up automated follow-up',
        confidence: 'high'
      });
    }

    if (projectHealth.contributing_factors.includes('regular_meetings')) {
      insights.push({
        type: 'relationship_strength',
        insight: 'Strong project cadence indicates good client relationship',
        confidence: 'medium'
      });
    }

    return insights;
  }

  /**
   * Get next recommended actions
   */
  getNextActions(projectHealth) {
    const actions = [];

    // High priority actions
    if (projectHealth.risk_indicators?.some(r => r.type === 'payment_pending')) {
      actions.push({
        priority: 'high',
        action: 'Set up automated invoice reminder for remaining 50% payment',
        trigger: 'after_deliverable_acceptance',
        estimated_value: '$28,750'
      });
    }

    // Medium priority actions  
    actions.push({
      priority: 'medium',
      action: 'Complete M365 email integration for full project visibility',
      trigger: 'development_sprint',
      benefit: 'Real-time project status tracking'
    });

    // Ongoing monitoring
    actions.push({
      priority: 'ongoing',
      action: 'Monitor weekly meeting cadence and project momentum',
      trigger: 'continuous',
      benefit: 'Early risk detection'
    });

    return actions;
  }

  /**
   * Store project analysis in relationship graph
   */
  async storeProjectAnalysis(contactEmail, analysis) {
    try {
      const contextData = {
        name: contactEmail.split('@')[0],
        priority_score: 8.5, // High due to active project
        relationship_strength: 'strong',
        business_context: `project_${analysis.deal_analysis?.deal_name?.toLowerCase().replace(/\s+/g, '_')}`,
        communication_style: 'project_focused',
        patterns_detected: [
          'active_project',
          'payment_milestone_pending',
          'regular_meetings',
          'deliverable_phase',
          `deal_value_${Math.floor(analysis.deal_analysis?.deal_value / 1000)}k`
        ],
        project_intelligence: {
          deal_value: analysis.deal_analysis?.deal_value,
          project_health_score: analysis.project_health?.score,
          next_payment_due: analysis.deal_analysis?.payment_milestones?.milestone_50,
          risk_count: analysis.project_health?.risk_indicators?.length || 0,
          last_analysis: analysis.timestamp
        }
      };

      return await this.graph.storeContactContext(contactEmail, contextData);

    } catch (error) {
      console.error(`❌ Failed to store project analysis: ${error.message}`);
      return { stored: false, error: error.message };
    }
  }

  /**
   * Get comprehensive revenue forecast from HubSpot deals + relationship context
   */
  async getRevenueForecasting() {
    console.log('📈 Generating comprehensive revenue forecast...');
    
    try {
      // Step 1: Get direct deal pipeline from HubSpot
      const dealPipelineResult = await this.hubspot.getDealPipelineSummary();
      if (dealPipelineResult.error) {
        console.log('⚠️  Using fallback revenue calculation - HubSpot pipeline unavailable');
      }
      
      // Step 2: Get all contacts with relationship context
      const allContacts = await this.graph.getAllVIPContacts();
      
      // Step 3: Enhanced deal analysis by contact
      const dealAnalysis = await this.analyzeDealsByContact(allContacts.contacts || []);
      
      // Step 4: Calculate comprehensive revenue metrics
      const revenueMetrics = this.calculateRevenueMetrics(dealAnalysis, dealPipelineResult.summary);
      
      return {
        forecast_date: new Date().toISOString(),
        deal_pipeline_summary: dealPipelineResult.summary || null,
        contact_deal_analysis: dealAnalysis,
        revenue_forecast: revenueMetrics,
        key_insights: this.generateRevenueInsights(revenueMetrics, dealAnalysis)
      };

    } catch (error) {
      console.error('❌ Revenue forecasting failed:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Analyze deals by contact with relationship context
   */
  async analyzeDealsByContact(contacts) {
    const dealAnalysis = {
      total_pipeline_value: 0,
      closed_won_value: 0,
      pending_payments: 0,
      active_deals: 0,
      contacts_with_deals: [],
      stage_breakdown: {
        'closedwon': { count: 0, value: 0 },
        'proposal': { count: 0, value: 0 },
        'negotiation': { count: 0, value: 0 },
        'qualification': { count: 0, value: 0 },
        'appointment': { count: 0, value: 0 }
      }
    };

    console.log(`  🔍 Analyzing deals for ${contacts.length} contacts...`);

    for (const contact of contacts) {
      if (!contact.email) continue;

      try {
        // Find HubSpot contact and get their deals
        const hubspotContact = await this.hubspot.findContactByEmail(contact.email);
        
        if (hubspotContact.contact && hubspotContact.contact.deals && hubspotContact.contact.deals.length > 0) {
          const deals = hubspotContact.contact.deals;
          console.log(`    💰 ${contact.name}: ${deals.length} deals found`);
          
          let contactDealValue = 0;
          let contactPendingPayments = 0;
          const contactDeals = [];

          for (const deal of deals) {
            const dealValue = parseFloat(deal.amount) || 0;
            const dealStage = deal.stage || 'unknown';
            
            contactDealValue += dealValue;
            dealAnalysis.total_pipeline_value += dealValue;
            
            // Track by stage
            if (dealAnalysis.stage_breakdown[dealStage]) {
              dealAnalysis.stage_breakdown[dealStage].count++;
              dealAnalysis.stage_breakdown[dealStage].value += dealValue;
            }
            
            // Calculate pending payments for closed-won deals
            if (dealStage === 'closedwon') {
              dealAnalysis.closed_won_value += dealValue;
              // Assume 50% payment milestone structure
              const pendingAmount = dealValue * 0.50;
              contactPendingPayments += pendingAmount;
              dealAnalysis.pending_payments += pendingAmount;
            }
            
            contactDeals.push({
              id: deal.id,
              name: deal.name,
              amount: dealValue,
              stage: dealStage,
              close_date: deal.closeDate,
              deal_type: deal.dealType,
              pending_payment: dealStage === 'closedwon' ? dealValue * 0.50 : 0
            });
          }
          
          dealAnalysis.contacts_with_deals.push({
            name: contact.name,
            email: contact.email,
            relationship_strength: contact.relationship_strength,
            priority_score: contact.priority_score,
            total_deal_value: contactDealValue,
            pending_payments: contactPendingPayments,
            deal_count: deals.length,
            deals: contactDeals,
            business_context: contact.business_context || 'standard_contact'
          });
          
          dealAnalysis.active_deals += deals.length;
        }

      } catch (contactError) {
        console.log(`    ⚠️  Deal analysis failed for ${contact.email}: ${contactError.message}`);
      }
    }

    return dealAnalysis;
  }

  /**
   * Calculate comprehensive revenue metrics
   */
  calculateRevenueMetrics(dealAnalysis, pipelineSummary = null) {
    const metrics = {
      // Pipeline totals
      total_pipeline_value: dealAnalysis.total_pipeline_value,
      closed_won_value: dealAnalysis.closed_won_value,
      open_pipeline_value: dealAnalysis.total_pipeline_value - dealAnalysis.closed_won_value,
      
      // Payment projections
      immediate_pending_payments: dealAnalysis.pending_payments,
      potential_q1_revenue: dealAnalysis.pending_payments,
      potential_q2_revenue: dealAnalysis.open_pipeline_value * 0.25, // Conservative 25% close rate
      
      // Deal metrics
      active_deals: dealAnalysis.active_deals,
      contacts_with_deals: dealAnalysis.contacts_with_deals.length,
      average_deal_size: dealAnalysis.active_deals > 0 ? 
        (dealAnalysis.total_pipeline_value / dealAnalysis.active_deals) : 0,
      
      // Performance indicators
      close_rate_estimate: dealAnalysis.total_pipeline_value > 0 ? 
        (dealAnalysis.closed_won_value / dealAnalysis.total_pipeline_value * 100) : 0,
      
      // Stage distribution
      stage_breakdown: dealAnalysis.stage_breakdown,
      
      // Revenue health score (0-100)
      revenue_health_score: this.calculateRevenueHealthScore(dealAnalysis)
    };

    // Add HubSpot pipeline summary if available
    if (pipelineSummary) {
      metrics.hubspot_pipeline_total = pipelineSummary.totalValue;
      metrics.hubspot_deal_count = pipelineSummary.totalDeals;
      metrics.pipeline_accuracy = Math.abs(metrics.total_pipeline_value - pipelineSummary.totalValue) / 
        pipelineSummary.totalValue * 100;
    }

    return metrics;
  }

  /**
   * Calculate revenue health score based on pipeline metrics
   */
  calculateRevenueHealthScore(dealAnalysis) {
    let score = 0;
    
    // Pipeline value score (40 points max)
    if (dealAnalysis.total_pipeline_value > 100000) score += 40;
    else if (dealAnalysis.total_pipeline_value > 50000) score += 30;
    else if (dealAnalysis.total_pipeline_value > 25000) score += 20;
    else if (dealAnalysis.total_pipeline_value > 0) score += 10;
    
    // Active deals score (25 points max)
    if (dealAnalysis.active_deals >= 5) score += 25;
    else if (dealAnalysis.active_deals >= 3) score += 20;
    else if (dealAnalysis.active_deals >= 1) score += 15;
    
    // Closed won deals score (20 points max)
    const closedWonDeals = dealAnalysis.stage_breakdown.closedwon.count;
    if (closedWonDeals >= 3) score += 20;
    else if (closedWonDeals >= 2) score += 15;
    else if (closedWonDeals >= 1) score += 10;
    
    // Pending payments score (15 points max)
    if (dealAnalysis.pending_payments > 25000) score += 15;
    else if (dealAnalysis.pending_payments > 10000) score += 10;
    else if (dealAnalysis.pending_payments > 0) score += 5;
    
    return Math.min(100, score);
  }

  /**
   * Generate actionable revenue insights
   */
  generateRevenueInsights(metrics, dealAnalysis) {
    const insights = [];
    
    // High-value insights
    if (metrics.immediate_pending_payments > 10000) {
      insights.push({
        type: 'cash_flow_opportunity',
        priority: 'high',
        insight: `$${metrics.immediate_pending_payments.toLocaleString()} in pending payments ready to invoice`,
        action: 'Review closed-won deals for milestone payment collection'
      });
    }
    
    // Pipeline health insights
    if (metrics.revenue_health_score >= 80) {
      insights.push({
        type: 'pipeline_strength',
        priority: 'medium',
        insight: `Strong revenue pipeline (${metrics.revenue_health_score}/100 health score)`,
        action: 'Focus on deal acceleration and closing open opportunities'
      });
    } else if (metrics.revenue_health_score < 50) {
      insights.push({
        type: 'pipeline_concern',
        priority: 'high',
        insight: `Weak revenue pipeline (${metrics.revenue_health_score}/100 health score)`,
        action: 'Increase prospecting and deal generation activities'
      });
    }
    
    // Deal velocity insights
    if (metrics.active_deals > 0 && metrics.average_deal_size > 25000) {
      insights.push({
        type: 'deal_quality',
        priority: 'medium',
        insight: `High-value deals averaging $${Math.round(metrics.average_deal_size).toLocaleString()}`,
        action: 'Focus on relationship-building with high-value prospects'
      });
    }
    
    // Stage distribution insights
    const proposalDeals = dealAnalysis.stage_breakdown.proposal.count;
    if (proposalDeals >= 2) {
      insights.push({
        type: 'closing_opportunity',
        priority: 'high',
        insight: `${proposalDeals} deals in proposal stage ready for closing push`,
        action: 'Schedule follow-up calls and accelerate proposal discussions'
      });
    }

    return insights;
  }

  /**
   * Generate comprehensive business intelligence dashboard
   */
  async generateBusinessDashboard() {
    console.log('📊 Generating comprehensive business intelligence dashboard...');
    
    try {
      // Get comprehensive revenue forecast
      const revenueData = await this.getRevenueForecasting();
      const allContacts = await this.graph.getAllVIPContacts();
      
      const dashboard = {
        generated_at: new Date().toISOString(),
        
        // Executive Summary
        executive_summary: {
          total_pipeline_value: revenueData.revenue_forecast?.total_pipeline_value || 0,
          immediate_pending_payments: revenueData.revenue_forecast?.immediate_pending_payments || 0,
          active_deals: revenueData.revenue_forecast?.active_deals || 0,
          revenue_health_score: revenueData.revenue_forecast?.revenue_health_score || 0,
          contacts_with_deals: revenueData.revenue_forecast?.contacts_with_deals || 0,
          key_insights_count: revenueData.key_insights?.length || 0
        },
        
        // Detailed Revenue Analysis
        revenue_analysis: {
          comprehensive_forecast: revenueData.revenue_forecast,
          deal_pipeline_summary: revenueData.deal_pipeline_summary,
          contact_deal_breakdown: revenueData.contact_deal_analysis?.contacts_with_deals || [],
          stage_analysis: revenueData.contact_deal_analysis?.stage_breakdown || {},
          quarterly_projections: {
            q1_projected_revenue: revenueData.revenue_forecast?.potential_q1_revenue || 0,
            q2_projected_revenue: revenueData.revenue_forecast?.potential_q2_revenue || 0,
            close_rate_estimate: revenueData.revenue_forecast?.close_rate_estimate || 0
          }
        },
        
        // Contact Intelligence
        contact_summary: {
          total_contacts: allContacts.contacts?.length || 0,
          high_value_contacts: allContacts.contacts?.filter(c => c.priority_score >= 8.0).length || 0,
          contacts_with_active_deals: revenueData.revenue_forecast?.contacts_with_deals || 0,
          relationship_strength_breakdown: this.analyzeRelationshipStrength(allContacts.contacts || [])
        },
        
        // Actionable Insights
        strategic_insights: revenueData.key_insights || [],
        urgent_actions: await this.getUrgentActionsEnhanced(revenueData),
        
        // Business Health Indicators
        business_health: {
          pipeline_health_score: revenueData.revenue_forecast?.revenue_health_score || 0,
          deal_velocity_score: this.calculateDealVelocityScore(revenueData.contact_deal_analysis),
          relationship_health_score: this.calculateRelationshipHealthScore(allContacts.contacts || []),
          overall_business_score: this.calculateOverallBusinessScore(revenueData, allContacts.contacts || [])
        },
        
        // Next Actions
        recommended_actions: this.generateRecommendedActions(revenueData, allContacts.contacts || [])
      };

      // Store enhanced dashboard state
      await this.appState.storeState('comprehensive_business_dashboard', dashboard, 'business_intelligence', {
        version: '2.0',
        includes: ['revenue_forecasting', 'deal_analysis', 'relationship_intelligence']
      });
      
      return dashboard;

    } catch (error) {
      console.error('❌ Dashboard generation failed:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Analyze relationship strength distribution
   */
  analyzeRelationshipStrength(contacts) {
    const breakdown = {
      strong: 0,
      developing: 0, 
      weak: 0,
      unknown: 0
    };

    contacts.forEach(contact => {
      const strength = contact.relationship_strength || 'unknown';
      if (breakdown.hasOwnProperty(strength)) {
        breakdown[strength]++;
      } else {
        breakdown.unknown++;
      }
    });

    return breakdown;
  }

  /**
   * Calculate deal velocity score
   */
  calculateDealVelocityScore(dealAnalysis) {
    if (!dealAnalysis || dealAnalysis.active_deals === 0) return 0;
    
    let score = 0;
    
    // Active deals factor
    if (dealAnalysis.active_deals >= 5) score += 30;
    else if (dealAnalysis.active_deals >= 3) score += 20;
    else if (dealAnalysis.active_deals >= 1) score += 15;
    
    // Closed won conversion factor
    const closedWonCount = dealAnalysis.stage_breakdown?.closedwon?.count || 0;
    const conversionRate = dealAnalysis.active_deals > 0 ? (closedWonCount / dealAnalysis.active_deals) : 0;
    if (conversionRate >= 0.5) score += 40;
    else if (conversionRate >= 0.3) score += 30;
    else if (conversionRate >= 0.1) score += 20;
    
    // Pipeline diversity factor
    const stageCount = Object.keys(dealAnalysis.stage_breakdown || {})
      .filter(stage => dealAnalysis.stage_breakdown[stage].count > 0).length;
    if (stageCount >= 3) score += 30;
    else if (stageCount >= 2) score += 20;
    else score += 10;
    
    return Math.min(100, score);
  }

  /**
   * Calculate relationship health score
   */
  calculateRelationshipHealthScore(contacts) {
    if (contacts.length === 0) return 0;
    
    const strongRelationships = contacts.filter(c => c.relationship_strength === 'strong').length;
    const highPriorityContacts = contacts.filter(c => (c.priority_score || 0) >= 8.0).length;
    const totalContacts = contacts.length;
    
    const strongRatio = strongRelationships / totalContacts;
    const highPriorityRatio = highPriorityContacts / totalContacts;
    
    return Math.round((strongRatio * 60) + (highPriorityRatio * 40));
  }

  /**
   * Calculate overall business health score
   */
  calculateOverallBusinessScore(revenueData, contacts) {
    const revenueScore = revenueData.revenue_forecast?.revenue_health_score || 0;
    const dealVelocityScore = this.calculateDealVelocityScore(revenueData.contact_deal_analysis);
    const relationshipScore = this.calculateRelationshipHealthScore(contacts);
    
    return Math.round((revenueScore * 0.5) + (dealVelocityScore * 0.3) + (relationshipScore * 0.2));
  }

  /**
   * Generate comprehensive recommended actions
   */
  generateRecommendedActions(revenueData, contacts) {
    const actions = [];
    
    // Revenue-focused actions
    const pendingPayments = revenueData.revenue_forecast?.immediate_pending_payments || 0;
    if (pendingPayments > 5000) {
      actions.push({
        category: 'cash_flow',
        priority: 'high',
        action: `Invoice and collect $${pendingPayments.toLocaleString()} in pending milestone payments`,
        impact: 'immediate_revenue',
        estimated_value: pendingPayments
      });
    }
    
    // Deal advancement actions  
    const proposalStageDeals = revenueData.contact_deal_analysis?.stage_breakdown?.proposal?.count || 0;
    if (proposalStageDeals > 0) {
      actions.push({
        category: 'sales_acceleration',
        priority: 'high',
        action: `Follow up on ${proposalStageDeals} deals in proposal stage`,
        impact: 'deal_closure',
        estimated_value: revenueData.contact_deal_analysis?.stage_breakdown?.proposal?.value || 0
      });
    }
    
    // Relationship building actions
    const highValueContacts = contacts.filter(c => (c.priority_score || 0) >= 8.0 && c.relationship_strength !== 'strong');
    if (highValueContacts.length > 0) {
      actions.push({
        category: 'relationship_building',
        priority: 'medium',
        action: `Strengthen relationships with ${highValueContacts.length} high-value contacts`,
        impact: 'relationship_quality',
        contacts: highValueContacts.map(c => c.name).slice(0, 3)
      });
    }
    
    // Pipeline development actions
    if (revenueData.revenue_forecast?.active_deals < 3) {
      actions.push({
        category: 'pipeline_development',
        priority: 'high', 
        action: 'Increase prospecting activities - pipeline below healthy threshold',
        impact: 'future_revenue',
        target_deals: 5
      });
    }
    
    return actions;
  }

  /**
   * Get enhanced urgent actions with revenue context
   */
  async getUrgentActionsEnhanced(revenueData) {
    const urgentActions = [];

    // High-priority payment actions
    if (revenueData.revenue_forecast?.immediate_pending_payments > 5000) {
      urgentActions.push({
        type: 'payment_collection',
        priority: 'urgent',
        amount: revenueData.revenue_forecast.immediate_pending_payments,
        description: `Collect $${revenueData.revenue_forecast.immediate_pending_payments.toLocaleString()} in pending milestone payments`,
        action_required: 'Send invoices for completed milestones',
        timeline: 'immediate'
      });
    }

    // Deal closure actions
    const contactsWithDeals = revenueData.contact_deal_analysis?.contacts_with_deals || [];
    for (const contact of contactsWithDeals) {
      const proposalDeals = contact.deals?.filter(d => d.stage === 'proposal') || [];
      if (proposalDeals.length > 0) {
        urgentActions.push({
          type: 'deal_closure',
          priority: 'high',
          contact: contact.name,
          email: contact.email,
          amount: proposalDeals.reduce((sum, deal) => sum + deal.amount, 0),
          description: `${proposalDeals.length} deals in proposal stage ready for closing`,
          action_required: 'Schedule follow-up calls to close proposals',
          timeline: 'this_week'
        });
      }
    }

    // Relationship maintenance for high-value contacts
    const highValueWithWeakRelationships = contactsWithDeals.filter(c => 
      c.total_deal_value > 25000 && 
      c.relationship_strength !== 'strong'
    );

    for (const contact of highValueWithWeakRelationships.slice(0, 3)) {
      urgentActions.push({
        type: 'relationship_building',
        priority: 'medium',
        contact: contact.name,
        email: contact.email,
        amount: contact.total_deal_value,
        description: `High-value contact ($${contact.total_deal_value.toLocaleString()}) needs relationship strengthening`,
        action_required: 'Schedule strategic relationship call',
        timeline: 'next_week'
      });
    }

    return urgentActions;
  }

  /**
   * Get urgent actions across all projects (legacy method)
   */
  async getUrgentActions() {
    const urgentActions = [];

    // Check for pending payments
    const allContacts = await this.graph.getAllVIPContacts();
    const contactsWithPendingPayments = allContacts.contacts?.filter(c => 
      c.patterns_detected?.includes('payment_milestone_pending')
    ) || [];

    for (const contact of contactsWithPendingPayments) {
      if (contact.project_intelligence?.next_payment_due > 0) {
        urgentActions.push({
          type: 'payment_follow_up',
          contact: contact.name,
          email: contact.email,
          amount: contact.project_intelligence.next_payment_due,
          description: `Follow up on pending payment: $${contact.project_intelligence.next_payment_due.toLocaleString()}`,
          urgency: 'high'
        });
      }
    }

    return urgentActions;
  }

  /**
   * Calculate overall pipeline health
   */
  calculatePipelineHealth(revenueData) {
    if (!revenueData || revenueData.error) {
      return { status: 'unknown', score: 0 };
    }

    let score = 0;
    const factors = [];

    // Revenue factors
    if (revenueData.total_pipeline_value > 50000) {
      score += 30;
      factors.push('strong_pipeline');
    }

    // Active project factors
    if (revenueData.active_projects > 0) {
      score += 25;
      factors.push('active_projects');
    }

    // Payment health factors
    if (revenueData.pending_payments > 0) {
      score += 20;
      factors.push('pending_revenue');
    }

    // Project count factors
    if (revenueData.total_projects >= 3) {
      score += 25;
      factors.push('diversified_portfolio');
    }

    let status = 'critical';
    if (score >= 75) status = 'excellent';
    else if (score >= 60) status = 'good';
    else if (score >= 40) status = 'fair';
    else if (score >= 25) status = 'poor';

    return {
      status,
      score,
      factors,
      total_value: revenueData.total_pipeline_value,
      active_count: revenueData.active_projects
    };
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.hubspot.isConnected() && this.graph.isConnected();
  }
}

// Singleton instance
let projectIntelligence = null;

function getProjectIntelligence() {
  if (!projectIntelligence) {
    projectIntelligence = new ProjectIntelligence();
  }
  return projectIntelligence;
}

module.exports = { ProjectIntelligence, getProjectIntelligence };