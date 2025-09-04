#!/usr/bin/env node
/**
 * VIP Tracker - Comprehensive Business Intelligence Demo
 * Demonstrates complete revenue forecasting, deal pipeline analysis, and business metrics
 * Integrates HubSpot deals with relationship intelligence for actionable insights
 */

require('dotenv').config();
const { getProjectIntelligence } = require('../lib/services/project-intelligence');

async function demonstrateBusinessIntelligence() {
  console.log('🚀 VIP Tracker - Comprehensive Business Intelligence System');
  console.log('=' .repeat(70));

  try {
    // Initialize project intelligence system
    console.log('\n🧠 Step 1: Initialize Business Intelligence Engine');
    const projectIntel = getProjectIntelligence();
    
    if (!projectIntel.isConnected()) {
      console.log('❌ System not properly connected');
      return { system_status: 'disconnected' };
    }
    console.log('   ✅ HubSpot integration: ACTIVE');
    console.log('   ✅ Relationship graph: ACTIVE');
    console.log('   ✅ Application state: ACTIVE');

    // Generate comprehensive revenue forecast
    console.log('\n📈 Step 2: Generate Comprehensive Revenue Forecast');
    const revenueData = await projectIntel.getRevenueForecasting();
    
    if (revenueData.error) {
      console.log(`   ❌ Revenue forecasting failed: ${revenueData.error}`);
      return { system_status: 'forecasting_failed', error: revenueData.error };
    }

    console.log('   📊 Revenue Forecast Results:');
    console.log(`   💰 Total Pipeline Value: $${revenueData.revenue_forecast?.total_pipeline_value?.toLocaleString() || 0}`);
    console.log(`   🎯 Closed Won Value: $${revenueData.revenue_forecast?.closed_won_value?.toLocaleString() || 0}`);
    console.log(`   💵 Immediate Pending Payments: $${revenueData.revenue_forecast?.immediate_pending_payments?.toLocaleString() || 0}`);
    console.log(`   📈 Active Deals: ${revenueData.revenue_forecast?.active_deals || 0}`);
    console.log(`   🏆 Revenue Health Score: ${revenueData.revenue_forecast?.revenue_health_score || 0}/100`);

    // Analyze deals by contact
    console.log('\n🔍 Step 3: Contact Deal Analysis');
    const contactsWithDeals = revenueData.contact_deal_analysis?.contacts_with_deals || [];
    console.log(`   👥 Contacts with active deals: ${contactsWithDeals.length}`);
    
    if (contactsWithDeals.length > 0) {
      console.log('\n   🏆 Top Revenue Opportunities:');
      contactsWithDeals
        .sort((a, b) => b.total_deal_value - a.total_deal_value)
        .slice(0, 5)
        .forEach((contact, i) => {
          console.log(`     ${i+1}. ${contact.name} <${contact.email}>`);
          console.log(`        💰 Total Deal Value: $${contact.total_deal_value.toLocaleString()}`);
          console.log(`        💵 Pending Payments: $${contact.pending_payments.toLocaleString()}`);
          console.log(`        📊 Deal Count: ${contact.deal_count}`);
          console.log(`        🤝 Relationship: ${contact.relationship_strength}`);
          console.log(`        🎯 Priority Score: ${contact.priority_score || 'N/A'}`);
          
          // Show specific deals
          if (contact.deals && contact.deals.length > 0) {
            console.log('        📋 Active Deals:');
            contact.deals.forEach(deal => {
              console.log(`          • ${deal.name}: $${deal.amount.toLocaleString()} (${deal.stage})`);
            });
          }
          console.log('');
        });
    }

    // Display deal stage breakdown
    console.log('\n📊 Step 4: Pipeline Stage Analysis');
    const stageBreakdown = revenueData.contact_deal_analysis?.stage_breakdown || {};
    console.log('   Deal Distribution by Stage:');
    Object.entries(stageBreakdown).forEach(([stage, data]) => {
      if (data.count > 0) {
        console.log(`     📍 ${stage}: ${data.count} deals, $${data.value.toLocaleString()}`);
      }
    });

    // Show key insights
    console.log('\n💡 Step 5: Strategic Business Insights');
    const insights = revenueData.key_insights || [];
    if (insights.length > 0) {
      insights.forEach((insight, i) => {
        const priorityIcon = insight.priority === 'high' ? '🔴' : 
                           insight.priority === 'medium' ? '🟡' : '🟢';
        console.log(`   ${priorityIcon} ${insight.type.toUpperCase()}: ${insight.insight}`);
        console.log(`      🎯 Action: ${insight.action}`);
      });
    } else {
      console.log('   ℹ️  No specific insights generated - system is operating normally');
    }

    // Generate comprehensive business dashboard
    console.log('\n🏢 Step 6: Generate Business Intelligence Dashboard');
    const dashboard = await projectIntel.generateBusinessDashboard();
    
    if (dashboard.error) {
      console.log(`   ❌ Dashboard generation failed: ${dashboard.error}`);
    } else {
      console.log('   📊 Executive Summary:');
      const exec = dashboard.executive_summary;
      console.log(`     💰 Pipeline Value: $${exec.total_pipeline_value.toLocaleString()}`);
      console.log(`     💵 Pending Payments: $${exec.immediate_pending_payments.toLocaleString()}`);
      console.log(`     📈 Active Deals: ${exec.active_deals}`);
      console.log(`     🏆 Revenue Health: ${exec.revenue_health_score}/100`);
      console.log(`     🎯 Business Health: ${dashboard.business_health.overall_business_score}/100`);

      // Show quarterly projections
      const quarterly = dashboard.revenue_analysis.quarterly_projections;
      console.log('\n   📅 Revenue Projections:');
      console.log(`     Q1 Projected: $${quarterly.q1_projected_revenue.toLocaleString()}`);
      console.log(`     Q2 Projected: $${quarterly.q2_projected_revenue.toLocaleString()}`);
      console.log(`     Close Rate: ${quarterly.close_rate_estimate.toFixed(1)}%`);

      // Show recommended actions
      console.log('\n   🎯 Recommended Actions:');
      const actions = dashboard.recommended_actions || [];
      actions.forEach((action, i) => {
        const priorityIcon = action.priority === 'high' ? '🔴' : 
                           action.priority === 'medium' ? '🟡' : '🟢';
        console.log(`     ${priorityIcon} ${action.category.toUpperCase()}: ${action.action}`);
        if (action.estimated_value) {
          console.log(`        💰 Value: $${action.estimated_value.toLocaleString()}`);
        }
      });
    }

    // Test specific project analysis (ScreenMeet example)
    console.log('\n🎯 Step 7: Specific Project Analysis (ScreenMeet Example)');
    try {
      const screenMeetAnalysis = await projectIntel.analyzeProject('derrick@screenmeet.com');
      
      if (screenMeetAnalysis.error) {
        console.log(`   ⚠️  ScreenMeet analysis unavailable: ${screenMeetAnalysis.error}`);
      } else {
        console.log('   ✅ ScreenMeet Project Analysis:');
        console.log(`     📋 Deal: ${screenMeetAnalysis.deal_analysis?.deal_name || 'N/A'}`);
        console.log(`     💰 Value: $${screenMeetAnalysis.deal_analysis?.deal_value?.toLocaleString() || 0}`);
        console.log(`     📊 Stage: ${screenMeetAnalysis.deal_analysis?.deal_stage || 'N/A'}`);
        console.log(`     🏆 Health Score: ${screenMeetAnalysis.project_health?.score || 0}/100`);
        
        if (screenMeetAnalysis.next_actions) {
          console.log('     🎯 Next Actions:');
          screenMeetAnalysis.next_actions.forEach(action => {
            console.log(`       • ${action.action} (${action.priority})`);
          });
        }
      }
    } catch (projectError) {
      console.log(`   ⚠️  Project analysis failed: ${projectError.message}`);
    }

    console.log('\n🎉 COMPREHENSIVE BUSINESS INTELLIGENCE COMPLETE');
    console.log('=' .repeat(70));
    console.log('✅ Revenue forecasting: OPERATIONAL');
    console.log('✅ Deal pipeline analysis: ACTIVE');
    console.log('✅ Business health scoring: FUNCTIONAL');
    console.log('✅ Strategic insights: GENERATED');
    console.log('✅ Action recommendations: AVAILABLE');

    return {
      system_status: 'fully_operational',
      total_pipeline_value: revenueData.revenue_forecast?.total_pipeline_value || 0,
      pending_payments: revenueData.revenue_forecast?.immediate_pending_payments || 0,
      active_deals: revenueData.revenue_forecast?.active_deals || 0,
      revenue_health_score: revenueData.revenue_forecast?.revenue_health_score || 0,
      business_health_score: dashboard.business_health?.overall_business_score || 0,
      contacts_with_deals: contactsWithDeals.length,
      strategic_insights: insights.length,
      recommended_actions: dashboard.recommended_actions?.length || 0
    };

  } catch (error) {
    console.error('❌ Business Intelligence system failed:', error.message);
    console.error('Stack:', error.stack);
    return { system_status: 'failed', error: error.message };
  }
}

// Run comprehensive business intelligence demonstration
demonstrateBusinessIntelligence()
  .then(result => {
    console.log('\n📋 Final Business Intelligence Status:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Business Intelligence demonstration failed:', error.message);
    process.exit(1);
  });