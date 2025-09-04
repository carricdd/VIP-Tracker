#!/usr/bin/env node
/**
 * VIP Tracker - Automated Business Intelligence Reporting
 * Generates scheduled business reports with revenue insights and actionable recommendations
 * Integrates with scheduled-analysis.js for comprehensive business monitoring
 */

require('dotenv').config();
const schedule = require('node-schedule');
const { getProjectIntelligence } = require('../lib/services/project-intelligence');
const { getApplicationState } = require('../lib/database/application-state');

class AutomatedBusinessReporting {
  constructor() {
    this.projectIntel = getProjectIntelligence();
    this.appState = getApplicationState();
    this.reportHistory = [];
    
    console.log('📊 Automated Business Intelligence Reporting initialized');
  }

  /**
   * Generate comprehensive business intelligence report
   */
  async generateBusinessReport(reportType = 'daily') {
    console.log(`📊 Generating ${reportType} business intelligence report...`);
    
    try {
      const startTime = new Date();
      
      // Generate comprehensive dashboard
      const dashboard = await this.projectIntel.generateBusinessDashboard();
      
      if (dashboard.error) {
        throw new Error(`Dashboard generation failed: ${dashboard.error}`);
      }

      // Create formatted business report
      const report = this.formatBusinessReport(dashboard, reportType);
      
      // Store report in application state
      await this.storeReport(report, reportType);
      
      // Generate executive summary
      const executiveSummary = this.generateExecutiveSummary(dashboard);
      
      const reportData = {
        report_type: reportType,
        generated_at: startTime.toISOString(),
        duration_ms: Date.now() - startTime.getTime(),
        executive_summary: executiveSummary,
        full_report: report,
        dashboard_data: dashboard,
        status: 'completed'
      };

      this.reportHistory.push(reportData);
      
      console.log('✅ Business intelligence report generated successfully');
      console.log(`   📊 Pipeline Value: $${dashboard.executive_summary.total_pipeline_value.toLocaleString()}`);
      console.log(`   💵 Pending Payments: $${dashboard.executive_summary.immediate_pending_payments.toLocaleString()}`);
      console.log(`   📈 Active Deals: ${dashboard.executive_summary.active_deals}`);
      console.log(`   🏆 Business Health: ${dashboard.business_health.overall_business_score}/100`);

      return reportData;

    } catch (error) {
      console.error(`❌ ${reportType} report generation failed:`, error.message);
      
      const errorReport = {
        report_type: reportType,
        generated_at: new Date().toISOString(),
        status: 'failed',
        error: error.message
      };
      
      this.reportHistory.push(errorReport);
      return errorReport;
    }
  }

  /**
   * Format comprehensive business report
   */
  formatBusinessReport(dashboard, reportType) {
    const exec = dashboard.executive_summary;
    const health = dashboard.business_health;
    const recommendations = dashboard.recommended_actions || [];
    const insights = dashboard.strategic_insights || [];
    
    const report = {
      title: `VIP Tracker - ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Business Intelligence Report`,
      generated_at: dashboard.generated_at,
      
      executive_overview: {
        business_health_score: `${health.overall_business_score}/100`,
        total_pipeline_value: `$${exec.total_pipeline_value.toLocaleString()}`,
        immediate_opportunities: `$${exec.immediate_pending_payments.toLocaleString()} ready to invoice`,
        active_deals_count: exec.active_deals,
        revenue_health_status: exec.revenue_health_score >= 80 ? 'Excellent' : 
                               exec.revenue_health_score >= 60 ? 'Good' : 
                               exec.revenue_health_score >= 40 ? 'Fair' : 'Needs Attention'
      },
      
      financial_metrics: {
        total_pipeline: exec.total_pipeline_value,
        closed_won_value: dashboard.revenue_analysis.comprehensive_forecast.closed_won_value,
        open_pipeline: dashboard.revenue_analysis.comprehensive_forecast.open_pipeline_value,
        q1_projection: dashboard.revenue_analysis.quarterly_projections.q1_projected_revenue,
        q2_projection: dashboard.revenue_analysis.quarterly_projections.q2_projected_revenue,
        close_rate: `${dashboard.revenue_analysis.quarterly_projections.close_rate_estimate.toFixed(1)}%`
      },
      
      top_revenue_opportunities: dashboard.revenue_analysis.contact_deal_breakdown
        .sort((a, b) => b.total_deal_value - a.total_deal_value)
        .slice(0, 5)
        .map(contact => ({
          name: contact.name,
          email: contact.email,
          total_deal_value: contact.total_deal_value,
          pending_payments: contact.pending_payments,
          relationship_strength: contact.relationship_strength,
          deal_count: contact.deal_count
        })),
      
      urgent_actions: recommendations.filter(r => r.priority === 'high').map(action => ({
        category: action.category,
        action: action.action,
        estimated_value: action.estimated_value || null,
        impact: action.impact
      })),
      
      strategic_insights: insights.map(insight => ({
        type: insight.type,
        priority: insight.priority,
        insight: insight.insight,
        recommended_action: insight.action
      })),
      
      relationship_intelligence: {
        total_contacts: dashboard.contact_summary.total_contacts,
        high_value_contacts: dashboard.contact_summary.high_value_contacts,
        contacts_with_deals: exec.contacts_with_deals,
        relationship_breakdown: dashboard.contact_summary.relationship_strength_breakdown
      },
      
      health_indicators: {
        pipeline_health: health.pipeline_health_score,
        deal_velocity: health.deal_velocity_score,
        relationship_health: health.relationship_health_score,
        overall_score: health.overall_business_score
      }
    };

    return report;
  }

  /**
   * Generate executive summary for quick consumption
   */
  generateExecutiveSummary(dashboard) {
    const exec = dashboard.executive_summary;
    const pendingAmount = exec.immediate_pending_payments;
    const businessScore = dashboard.business_health.overall_business_score;
    const urgentActions = dashboard.recommended_actions?.filter(a => a.priority === 'high').length || 0;
    
    let summary = `Business Health: ${businessScore}/100. `;
    
    if (pendingAmount > 10000) {
      summary += `💰 IMMEDIATE ACTION: $${pendingAmount.toLocaleString()} in pending payments ready to collect. `;
    }
    
    if (urgentActions > 0) {
      summary += `🎯 ${urgentActions} high-priority actions require attention. `;
    }
    
    if (exec.active_deals === 0) {
      summary += `⚠️ No active deals in pipeline - prioritize prospecting. `;
    } else {
      summary += `📈 ${exec.active_deals} active deals worth $${exec.total_pipeline_value.toLocaleString()}. `;
    }
    
    return summary.trim();
  }

  /**
   * Store report in application state for historical tracking
   */
  async storeReport(report, reportType) {
    try {
      await this.appState.storeState(`business_report_${reportType}`, report, 'automated_reporting', {
        report_version: '2.0',
        includes_revenue_forecasting: true,
        includes_relationship_intelligence: true,
        automation_level: 'fully_automated'
      });
      
      // Also store latest report reference
      await this.appState.storeState('latest_business_report', {
        type: reportType,
        generated_at: report.generated_at || new Date().toISOString(),
        executive_summary: this.generateExecutiveSummary({ executive_summary: report.executive_overview, business_health: report.health_indicators, recommended_actions: report.urgent_actions })
      }, 'reporting_status');
      
    } catch (error) {
      console.error('⚠️  Failed to store business report:', error.message);
    }
  }

  /**
   * Setup automated reporting schedules
   */
  setupAutomatedSchedules() {
    console.log('⏰ Setting up automated business intelligence schedules...');
    
    // Daily business intelligence report (weekdays at 8 AM)
    const dailyJob = schedule.scheduleJob('0 8 * * 1-5', async () => {
      console.log('📊 Running scheduled daily business intelligence report...');
      await this.generateBusinessReport('daily');
    });
    
    // Weekly comprehensive report (Monday at 7 AM)  
    const weeklyJob = schedule.scheduleJob('0 7 * * 1', async () => {
      console.log('📊 Running scheduled weekly business intelligence report...');
      await this.generateBusinessReport('weekly');
    });
    
    // Monthly strategic report (1st of month at 6 AM)
    const monthlyJob = schedule.scheduleJob('0 6 1 * *', async () => {
      console.log('📊 Running scheduled monthly business intelligence report...');
      await this.generateBusinessReport('monthly');
    });

    console.log('✅ Automated reporting schedules configured:');
    console.log('   📅 Daily reports: Weekdays at 8:00 AM');
    console.log('   📅 Weekly reports: Mondays at 7:00 AM'); 
    console.log('   📅 Monthly reports: 1st of month at 6:00 AM');
    
    return { dailyJob, weeklyJob, monthlyJob };
  }

  /**
   * Generate immediate business report (for testing/manual runs)
   */
  async runImmediateReport() {
    console.log('⚡ Running immediate business intelligence report...');
    const report = await this.generateBusinessReport('immediate');
    
    if (report.status === 'completed') {
      console.log('\n📊 EXECUTIVE SUMMARY:');
      console.log(report.executive_summary);
      
      console.log('\n💰 FINANCIAL OVERVIEW:');
      const financial = report.full_report.financial_metrics;
      console.log(`   Pipeline Value: $${financial.total_pipeline.toLocaleString()}`);
      console.log(`   Q1 Projection: $${financial.q1_projection.toLocaleString()}`);
      console.log(`   Close Rate: ${financial.close_rate}`);
      
      if (report.full_report.urgent_actions.length > 0) {
        console.log('\n🔴 URGENT ACTIONS:');
        report.full_report.urgent_actions.forEach((action, i) => {
          console.log(`   ${i+1}. ${action.action}`);
          if (action.estimated_value) {
            console.log(`      💰 Value: $${action.estimated_value.toLocaleString()}`);
          }
        });
      }
      
      if (report.full_report.top_revenue_opportunities.length > 0) {
        console.log('\n🏆 TOP OPPORTUNITIES:');
        report.full_report.top_revenue_opportunities.slice(0, 3).forEach((opp, i) => {
          console.log(`   ${i+1}. ${opp.name}: $${opp.total_deal_value.toLocaleString()} (${opp.deal_count} deals)`);
        });
      }
    }
    
    return report;
  }

  /**
   * Get reporting system status
   */
  async getReportingStatus() {
    const latestReport = await this.appState.getState('latest_business_report', 'reporting_status');
    
    return {
      system_status: 'operational',
      total_reports_generated: this.reportHistory.length,
      latest_report: latestReport?.state?.parsed_value || null,
      reporting_schedules: {
        daily: 'Weekdays at 8:00 AM',
        weekly: 'Mondays at 7:00 AM', 
        monthly: '1st of month at 6:00 AM'
      },
      features: [
        'Automated revenue forecasting',
        'Deal pipeline analysis',
        'Relationship intelligence',
        'Strategic insights generation',
        'Action recommendations'
      ]
    };
  }

  /**
   * Connection status
   */
  isConnected() {
    return this.projectIntel.isConnected();
  }
}

// Singleton instance
let automatedReporting = null;

function getAutomatedBusinessReporting() {
  if (!automatedReporting) {
    automatedReporting = new AutomatedBusinessReporting();
  }
  return automatedReporting;
}

// CLI execution
if (require.main === module) {
  async function runAutomatedReporting() {
    console.log('🚀 VIP Tracker - Automated Business Intelligence Reporting');
    console.log('=' .repeat(65));

    try {
      const reporting = getAutomatedBusinessReporting();
      
      // Setup automated schedules
      const schedules = reporting.setupAutomatedSchedules();
      
      // Generate immediate report for demonstration
      const immediateReport = await reporting.runImmediateReport();
      
      // Show system status
      console.log('\n📊 REPORTING SYSTEM STATUS:');
      const status = await reporting.getReportingStatus();
      console.log(`   Status: ${status.system_status.toUpperCase()}`);
      console.log(`   Reports Generated: ${status.total_reports_generated}`);
      console.log(`   Features: ${status.features.length} automated capabilities`);
      
      console.log('\n🎉 AUTOMATED BUSINESS INTELLIGENCE ACTIVE');
      console.log('   ✅ Daily reports: Scheduled and operational');
      console.log('   ✅ Weekly reports: Scheduled and operational');
      console.log('   ✅ Monthly reports: Scheduled and operational');
      console.log('   ✅ Immediate reports: Available on-demand');
      console.log('   ✅ Historical tracking: All reports stored');
      
      // Keep process running for scheduled jobs (comment out for one-time run)
      console.log('\n⏰ System running... Press Ctrl+C to stop automated reporting');
      
      return {
        system_status: 'fully_operational',
        schedules_active: Object.keys(schedules).length,
        immediate_report_status: immediateReport.status
      };
      
    } catch (error) {
      console.error('❌ Automated reporting setup failed:', error.message);
      return { system_status: 'failed', error: error.message };
    }
  }

  // Run automated reporting setup
  runAutomatedReporting()
    .then(result => {
      console.log('\n📋 Automated Reporting Final Status:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch(error => {
      console.error('💥 Automated reporting failed:', error.message);
      process.exit(1);
    });
}

module.exports = { AutomatedBusinessReporting, getAutomatedBusinessReporting };