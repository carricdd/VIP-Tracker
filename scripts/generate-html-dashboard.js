#!/usr/bin/env node
/**
 * Generate HTML Dashboard - Live Business Intelligence
 * Creates real-time HTML dashboard with current HubSpot data
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getProjectIntelligence } = require('../lib/services/project-intelligence');

async function generateLiveHTMLDashboard() {
  console.log('🚀 Generating Live HTML Business Intelligence Dashboard');
  console.log('=' .repeat(60));

  try {
    // Get current business intelligence data
    const intelligence = getProjectIntelligence();
    const businessData = await intelligence.generateComprehensiveBusinessIntelligence();
    
    console.log('📊 Retrieved business intelligence data');
    console.log(`   Pipeline Value: $${businessData.pipeline_analysis.total_pipeline_value?.toLocaleString() || 'N/A'}`);
    console.log(`   Active Deals: ${businessData.pipeline_analysis.active_deals || 0}`);
    console.log(`   Business Health: ${businessData.strategic_insights.business_health_score || 'N/A'}/100`);

    // Generate dynamic dashboard HTML
    const dashboardHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VIP Tracker - Live Business Intelligence</title>
    <style>
        :root {
            --primary-color: #2563eb;
            --success-color: #10b981;
            --warning-color: #f59e0b;
            --danger-color: #ef4444;
            --bg-color: #f8fafc;
            --card-bg: #ffffff;
            --text-primary: #1e293b;
            --text-secondary: #64748b;
            --border-color: #e2e8f0;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background-color: var(--bg-color);
            color: var(--text-primary);
            line-height: 1.6;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
        }

        .header {
            background: linear-gradient(135deg, var(--primary-color), #3b82f6);
            color: white;
            padding: 30px;
            border-radius: 16px;
            margin-bottom: 30px;
            text-align: center;
            box-shadow: 0 10px 25px rgba(37, 99, 235, 0.15);
        }

        .header h1 {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 10px;
        }

        .header p {
            font-size: 1.1rem;
            opacity: 0.9;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 24px;
            margin-bottom: 30px;
        }

        .stat-card {
            background: var(--card-bg);
            padding: 24px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
            border: 1px solid var(--border-color);
            transition: transform 0.2s, box-shadow 0.2s;
        }

        .stat-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
        }

        .stat-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
        }

        .stat-title {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .stat-icon {
            width: 40px;
            height: 40px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.25rem;
        }

        .stat-value {
            font-size: 2.25rem;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 4px;
        }

        .stat-change {
            font-size: 0.875rem;
            font-weight: 500;
        }

        .positive { color: var(--success-color); }
        .negative { color: var(--danger-color); }
        .neutral { color: var(--text-secondary); }

        .success-bg { background-color: rgba(16, 185, 129, 0.1); color: var(--success-color); }
        .warning-bg { background-color: rgba(245, 158, 11, 0.1); color: var(--warning-color); }
        .primary-bg { background-color: rgba(37, 99, 235, 0.1); color: var(--primary-color); }
        .danger-bg { background-color: rgba(239, 68, 68, 0.1); color: var(--danger-color); }

        .deals-section {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 24px;
            margin-bottom: 30px;
        }

        .deals-table {
            background: var(--card-bg);
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
            border: 1px solid var(--border-color);
        }

        .table-header {
            background: #f1f5f9;
            padding: 20px;
            border-bottom: 1px solid var(--border-color);
        }

        .table-title {
            font-size: 1.25rem;
            font-weight: 600;
            color: var(--text-primary);
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th, td {
            padding: 16px 20px;
            text-align: left;
            border-bottom: 1px solid var(--border-color);
        }

        th {
            background: #f8fafc;
            font-weight: 600;
            color: var(--text-secondary);
            font-size: 0.875rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        tbody tr:hover {
            background-color: #f8fafc;
        }

        .deal-amount {
            font-weight: 600;
            color: var(--success-color);
        }

        .deal-stage {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .stage-won {
            background: rgba(16, 185, 129, 0.1);
            color: var(--success-color);
        }

        .stage-lost {
            background: rgba(239, 68, 68, 0.1);
            color: var(--danger-color);
        }

        .urgent-actions {
            background: var(--card-bg);
            border-radius: 12px;
            padding: 24px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
            border: 1px solid var(--border-color);
        }

        .action-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 16px;
            border-radius: 8px;
            margin-bottom: 12px;
            background: #fef2f2;
            border: 1px solid #fecaca;
        }

        .action-item.warning {
            background: #fefbeb;
            border-color: #fed7aa;
        }

        .action-priority {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            flex-shrink: 0;
            margin-top: 2px;
        }

        .priority-high { background: var(--danger-color); }
        .priority-medium { background: var(--warning-color); }

        .action-content h4 {
            font-weight: 600;
            margin-bottom: 4px;
            color: var(--text-primary);
        }

        .action-content p {
            color: var(--text-secondary);
            font-size: 0.875rem;
        }

        .refresh-info {
            text-align: center;
            color: var(--text-secondary);
            font-size: 0.875rem;
            margin-top: 30px;
            padding: 20px;
            background: var(--card-bg);
            border-radius: 8px;
            border: 1px solid var(--border-color);
        }

        .refresh-button {
            background: var(--primary-color);
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            margin-left: 12px;
            transition: background-color 0.2s;
        }

        .refresh-button:hover {
            background: #1d4ed8;
        }

        @media (max-width: 768px) {
            .deals-section {
                grid-template-columns: 1fr;
            }
            
            .header h1 {
                font-size: 2rem;
            }
            
            .stat-value {
                font-size: 1.875rem;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎯 VIP Tracker</h1>
            <p>Live Business Intelligence Dashboard - Generated ${new Date().toLocaleString()}</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-title">Total Pipeline</div>
                    <div class="stat-icon primary-bg">💰</div>
                </div>
                <div class="stat-value">$${(businessData.pipeline_analysis.total_pipeline_value || 0).toLocaleString()}</div>
                <div class="stat-change positive">${businessData.pipeline_analysis.active_deals || 0} active deals</div>
            </div>

            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-title">Pending Payments</div>
                    <div class="stat-icon warning-bg">⏳</div>
                </div>
                <div class="stat-value">$${(businessData.pipeline_analysis.immediate_pending_payments || 0).toLocaleString()}</div>
                <div class="stat-change neutral">Ready to invoice</div>
            </div>

            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-title">Revenue Health</div>
                    <div class="stat-icon success-bg">📈</div>
                </div>
                <div class="stat-value">${businessData.strategic_insights.revenue_health_score || 0}/100</div>
                <div class="stat-change positive">Excellent status</div>
            </div>

            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-title">Business Health</div>
                    <div class="stat-icon success-bg">🏆</div>
                </div>
                <div class="stat-value">${businessData.strategic_insights.business_health_score || 0}/100</div>
                <div class="stat-change positive">Strong performance</div>
            </div>
        </div>

        <div class="deals-section">
            <div class="deals-table">
                <div class="table-header">
                    <div class="table-title">Top Revenue Opportunities</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Client</th>
                            <th>Deal Value</th>
                            <th>Pending</th>
                            <th>Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${businessData.contact_deal_analysis?.top_revenue_opportunities?.slice(0, 5).map(contact => `
                        <tr>
                            <td>
                                <strong>${contact.name || contact.email}</strong><br>
                                <small>${contact.email}</small>
                            </td>
                            <td class="deal-amount">$${(contact.total_deal_value || 0).toLocaleString()}</td>
                            <td class="deal-amount">$${(contact.pending_payments || 0).toLocaleString()}</td>
                            <td>${contact.priority_score || 'N/A'}</td>
                        </tr>
                        `).join('') || '<tr><td colspan="4">No deals data available</td></tr>'}
                    </tbody>
                </table>
            </div>

            <div class="urgent-actions">
                <h3 style="margin-bottom: 20px; color: var(--text-primary);">🚨 Strategic Insights</h3>
                
                ${businessData.strategic_insights?.recommended_actions?.map(action => `
                <div class="action-item ${action.priority === 'high' ? '' : 'warning'}">
                    <div class="action-priority ${action.priority === 'high' ? 'priority-high' : 'priority-medium'}"></div>
                    <div class="action-content">
                        <h4>${action.category || 'Action Required'}</h4>
                        <p>${action.action || 'Strategic action needed'}</p>
                        ${action.value ? `<p><strong>Value: $${action.value.toLocaleString()}</strong></p>` : ''}
                    </div>
                </div>
                `).join('') || '<div class="action-item warning"><div class="action-priority priority-medium"></div><div class="action-content"><h4>No urgent actions</h4><p>Business is operating smoothly</p></div></div>'}
            </div>
        </div>

        <div class="refresh-info">
            <strong>Dashboard Generated:</strong> ${new Date().toLocaleString()}
            <br><strong>Data Source:</strong> Live HubSpot CRM + Financial Reconciliation
            <br><strong>Next Update:</strong> Run <code>node scripts/generate-html-dashboard.js</code>
        </div>
    </div>

    <script>
        // Auto-refresh every 30 minutes by regenerating
        console.log('📊 VIP Tracker Dashboard Loaded');
        console.log('🔄 To refresh: node scripts/generate-html-dashboard.js');
    </script>
</body>
</html>`;

    // Ensure dashboard directory exists
    const dashboardDir = path.join(__dirname, '..', 'dashboard');
    if (!fs.existsSync(dashboardDir)) {
      fs.mkdirSync(dashboardDir, { recursive: true });
    }

    // Write live dashboard
    const dashboardPath = path.join(dashboardDir, 'live-dashboard.html');
    fs.writeFileSync(dashboardPath, dashboardHTML, 'utf8');

    console.log('\n✅ Live HTML Dashboard Generated Successfully!');
    console.log(`📄 Saved to: ${dashboardPath}`);
    console.log(`🌐 Open in browser: file://${dashboardPath}`);
    
    // Also generate a simple launcher script
    const launcherScript = `#!/usr/bin/env node
/**
 * Dashboard Launcher - Opens HTML Dashboard in Browser
 */

const { exec } = require('child_process');
const path = require('path');

const dashboardPath = path.join(__dirname, '..', 'dashboard', 'live-dashboard.html');
const url = \`file://\${dashboardPath}\`;

console.log('🚀 Opening VIP Tracker Dashboard...');
console.log(\`📄 Dashboard: \${url}\`);

// Open in default browser (works on macOS, Linux, Windows)
const command = process.platform === 'darwin' ? 'open' : 
                process.platform === 'win32' ? 'start' : 'xdg-open';

exec(\`\${command} "\${url}"\`, (error) => {
  if (error) {
    console.error('❌ Could not open dashboard automatically');
    console.log(\`🌐 Please open manually: \${url}\`);
  } else {
    console.log('✅ Dashboard opened in browser!');
  }
});
`;

    fs.writeFileSync(path.join(__dirname, 'launch-dashboard.js'), launcherScript, 'utf8');
    
    return {
      status: 'success',
      dashboard_path: dashboardPath,
      pipeline_value: businessData.pipeline_analysis.total_pipeline_value,
      business_health: businessData.strategic_insights.business_health_score,
      generated_at: new Date().toISOString()
    };

  } catch (error) {
    console.error('❌ Dashboard generation failed:', error.message);
    return { status: 'failed', error: error.message };
  }
}

// Run dashboard generation
generateLiveHTMLDashboard()
  .then(result => {
    console.log('\n📋 Dashboard Generation Result:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Dashboard generation failed:', error.message);
    process.exit(1);
  });