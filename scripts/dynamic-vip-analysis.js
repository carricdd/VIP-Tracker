#!/usr/bin/env node

/**
 * VIP Tracker - Dynamic Graph-Based Analysis
 * Uses MCP-driven sub-agents with Zep knowledge graph
 */

const { MCPAgentOrchestrator } = require('../lib/sub-agents/mcp-agent-orchestrator');

console.log('🧠 VIP Tracker - Dynamic Graph-Based Analysis');
console.log('==============================================\n');

class DynamicVIPAnalyzer {
  constructor() {
    this.orchestrator = new MCPAgentOrchestrator();
    this.analysisResults = [];
  }

  async runAnalysis() {
    console.log('🚀 Starting dynamic VIP analysis with MCP sub-agents...\n');

    // Sample contacts from recent emails
    const contacts = [
      {
        email: 'steve.struthers@techstaffglobal.com',
        emailContent: {
          subject: 'Re: Connecting Up',
          body: 'Thanks Carric, it was a weird infection from some bug bites that spread quickly to my neck and blew up. luckily the doctors found the right antibiotic, and I recovered over a couple of weeks. Getting back to work on Monday.',
          from: 'steve.struthers@techstaffglobal.com'
        }
      },
      {
        email: 'fernando.reiser@lifescan.com', 
        emailContent: {
          subject: 'URGENT: Q4 Integration Timeline',
          body: 'Need immediate response on the Q4 integration timeline. Client is requesting updated delivery dates.',
          from: 'fernando.reiser@lifescan.com'
        }
      },
      {
        email: 'nathan.sportsman@praetorian.com',
        emailContent: {
          subject: 'Re: Security Assessment Update', 
          body: 'All good man, thanks for the update. Looks like everything is on track.',
          from: 'nathan.sportsman@praetorian.com'
        }
      },
      {
        email: 'notifications@zohocrm.com',
        emailContent: {
          subject: 'Attention! You have reached 80% of your API Credit Limit',
          body: 'You have consumed 4332 credits through API calls. Please take immediate action to address this.',
          from: 'notifications@zohocrm.com'
        }
      },
      {
        email: 'neal@macneal-lcb.com',
        emailContent: {
          subject: 'Re: Coalition Allies Webpage',
          body: 'FYI - your logo etc is now live on the trusted partners section of our website.',
          from: 'neal@macneal-lcb.com'
        }
      }
    ];

    // Analyze each contact using MCP sub-agents
    for (const contact of contacts) {
      console.log(`\n📧 Analyzing: ${contact.email}`);
      console.log(`   Subject: "${contact.emailContent.subject}"`);
      
      const analysis = await this.orchestrator.analyzeContact(
        contact.email, 
        contact.emailContent
      );
      
      this.analysisResults.push(analysis);
      
      console.log(`   🎯 Final Priority: ${analysis.finalPriority}`);
      console.log(`   ⚡ Action Required: ${analysis.actionRequired ? 'Yes' : 'No'}`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n📊 Analysis Summary');
    console.log('===================');
    
    // Sort by priority
    const sortedResults = this.analysisResults.sort((a, b) => b.finalPriority - a.finalPriority);
    
    console.log('\n🔴 HIGH PRIORITY CONTACTS:');
    sortedResults
      .filter(r => r.finalPriority >= 8.0)
      .forEach(result => {
        console.log(`  • ${result.contact} (${result.finalPriority})`);
        console.log(`    ${result.analysis.priority.reasoning}`);
      });

    console.log('\n🟡 MEDIUM PRIORITY CONTACTS:');
    sortedResults
      .filter(r => r.finalPriority >= 5.0 && r.finalPriority < 8.0)
      .forEach(result => {
        console.log(`  • ${result.contact} (${result.finalPriority})`);
        console.log(`    ${result.analysis.priority.reasoning}`);
      });

    console.log('\n🟢 LOW PRIORITY CONTACTS:');
    sortedResults
      .filter(r => r.finalPriority < 5.0)
      .forEach(result => {
        console.log(`  • ${result.contact} (${result.finalPriority})`);
        console.log(`    ${result.analysis.priority.reasoning}`);
      });

    console.log('\n💡 INTELLIGENCE INSIGHTS:');
    console.log('=========================');

    // Pattern analysis
    const allPatterns = this.analysisResults.flatMap(r => r.analysis.patterns.patterns_detected);
    const uniquePatterns = [...new Set(allPatterns)];
    console.log(`📋 Patterns Detected: ${uniquePatterns.join(', ') || 'None'}`);

    // Action summary  
    const actionRequired = this.analysisResults.filter(r => r.actionRequired).length;
    console.log(`⚡ Actions Required: ${actionRequired} contacts`);

    // Relationship insights
    const strongRelationships = this.analysisResults.filter(r => 
      r.analysis.relationship.relationship_strength === 'strong'
    ).length;
    console.log(`🤝 Strong Relationships: ${strongRelationships} contacts`);

    console.log('\n🎯 NEXT STEPS:');
    console.log('==============');
    console.log('1. Implement real MCP server connections to Zep and Supabase');
    console.log('2. Replace mock analysis with actual Claude sub-agent calls');
    console.log('3. Enable dynamic priority learning from user feedback');
    console.log('4. Integrate with email scheduler for automated processing');

    return this.analysisResults;
  }
}

// Run the analysis
async function main() {
  try {
    const analyzer = new DynamicVIPAnalyzer();
    const results = await analyzer.runAnalysis();
    
    console.log('\n✅ Dynamic VIP analysis completed');
    console.log(`📊 Analyzed ${results.length} contacts using MCP sub-agent architecture`);
    
  } catch (error) {
    console.error('❌ Analysis failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { DynamicVIPAnalyzer };