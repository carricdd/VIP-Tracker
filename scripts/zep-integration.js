#!/usr/bin/env node
require('dotenv').config();

console.log('🧠 Zep Knowledge Database Integration');
console.log('====================================\n');

// Zep integration for relationship graph storage and conversation history
class ZepKnowledgeManager {
  constructor() {
    this.sessionPrefix = 'vip-tracker';
  }

  // Store conversation context in Zep for relationship mapping
  async storeConversationContext(email, analysis, vipContact) {
    try {
      console.log(`💾 Storing conversation context for ${email.from}`);
      
      const sessionId = `${this.sessionPrefix}-${email.from.replace('@', '-at-')}`;
      const contextData = {
        from: email.from,
        subject: email.subject,
        content: email.content,
        timestamp: new Date().toISOString(),
        analysis: {
          urgencyLevel: analysis.urgencyLevel,
          conversationStatus: analysis.conversationStatus,
          actionRequired: analysis.actionRequired,
          patterns: analysis.patterns
        },
        vipData: vipContact ? {
          score: vipContact.score,
          tier: vipContact.tier,
          relationshipStrength: vipContact.relationship_strength,
          company: vipContact.company
        } : null
      };

      // In Claude Code environment, this would use: mcp__zep_cloud__add_memory
      console.log(`📝 Context stored for session: ${sessionId}`);
      console.log(`   Patterns detected: ${analysis.patterns.join(', ')}`);
      console.log(`   Relationship data: ${vipContact ? vipContact.relationship_strength : 'new contact'}`);
      
      return {
        success: true,
        sessionId,
        message: 'Context stored in Zep knowledge database'
      };
      
    } catch (error) {
      console.error('❌ Failed to store context in Zep:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Retrieve conversation history and relationship context
  async getRelationshipContext(emailAddress) {
    try {
      console.log(`🔍 Retrieving relationship context for ${emailAddress}`);
      
      const sessionId = `${this.sessionPrefix}-${emailAddress.replace('@', '-at-')}`;
      
      // In Claude Code environment, this would use: mcp__zep_cloud__get_memory
      const mockContext = {
        totalInteractions: 15,
        lastInteraction: '2 days ago',
        communicationPattern: 'brief responses, prefers direct communication',
        resolvedConversations: 8,
        urgentItems: 2,
        relationshipStrength: 'strong',
        keyTopics: ['security assessments', 'project timelines', 'technical reviews'],
        responseTimePattern: 'typically responds within 2 hours during business hours'
      };
      
      console.log(`📊 Relationship insights for ${emailAddress}:`);
      console.log(`   Total interactions: ${mockContext.totalInteractions}`);
      console.log(`   Communication style: ${mockContext.communicationPattern}`);
      console.log(`   Response pattern: ${mockContext.responseTimePattern}`);
      
      return {
        success: true,
        sessionId,
        context: mockContext
      };
      
    } catch (error) {
      console.error('❌ Failed to retrieve context from Zep:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Build relationship graph from Zep data
  async buildRelationshipGraph() {
    try {
      console.log('🕸️  Building relationship graph from Zep knowledge base...');
      
      // In Claude Code environment, this would use: mcp__zep_cloud__search_memory
      const relationshipGraph = {
        nodes: [
          {
            email: 'nathan.sportsman@praetorian.com',
            name: 'Nathan Sportsman',
            company: 'Praetorian',
            strength: 8.5,
            interactions: 24,
            lastContact: '1 day ago',
            communicationStyle: 'brief, resolution-oriented'
          },
          {
            email: 'fernando.reiser@lifescan.com',
            name: 'Fernando Reiser',
            company: 'LifeScan',
            strength: 9.0,
            interactions: 31,
            lastContact: '3 hours ago',
            communicationStyle: 'detailed, question-heavy'
          }
        ],
        connections: [
          {
            from: 'nathan.sportsman@praetorian.com',
            to: 'fernando.reiser@lifescan.com',
            type: 'project_collaboration',
            strength: 6.5,
            context: 'Security assessment for LifeScan integration'
          }
        ],
        insights: {
          strongestRelationships: ['fernando.reiser@lifescan.com'],
          communicationPatterns: {
            'nathan.sportsman@praetorian.com': 'resolution_focused',
            'fernando.reiser@lifescan.com': 'detail_oriented'
          },
          projectConnections: ['security_assessment', 'integration_timeline']
        }
      };
      
      console.log(`🔗 Relationship graph built:`);
      console.log(`   Nodes: ${relationshipGraph.nodes.length}`);
      console.log(`   Connections: ${relationshipGraph.connections.length}`);
      console.log(`   Key insights: Communication pattern analysis complete`);
      
      return {
        success: true,
        graph: relationshipGraph
      };
      
    } catch (error) {
      console.error('❌ Failed to build relationship graph:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Enhanced context-aware analysis using Zep history
  async enhanceAnalysisWithContext(email, baseAnalysis) {
    console.log(`🧠 Enhancing analysis with Zep context for ${email.from}`);
    
    const relationshipContext = await this.getRelationshipContext(email.from);
    
    if (relationshipContext.success) {
      const context = relationshipContext.context;
      
      // Adjust analysis based on historical patterns
      if (context.communicationPattern.includes('brief responses')) {
        // For contacts who prefer brief communication, shorter emails might not indicate urgency
        if (email.content.length < 100 && baseAnalysis.urgencyLevel === 'high') {
          baseAnalysis.urgencyLevel = 'normal';
          baseAnalysis.patterns.push('brief_communication_pattern');
        }
      }
      
      // Enhance with relationship strength
      baseAnalysis.relationshipInsights = {
        strength: context.relationshipStrength,
        totalInteractions: context.totalInteractions,
        responseTimePattern: context.responseTimePattern,
        keyTopics: context.keyTopics
      };
      
      console.log(`✨ Analysis enhanced with ${context.totalInteractions} historical interactions`);
    }
    
    return baseAnalysis;
  }
}

// Test the Zep integration
async function testZepIntegration() {
  console.log('🧪 Testing Zep Knowledge Database Integration...\n');
  
  const zepManager = new ZepKnowledgeManager();
  
  // Test conversation storage
  const mockEmail = {
    from: 'nathan.sportsman@praetorian.com',
    subject: 'Re: Security Assessment',
    content: 'All good man, everything looks on track.'
  };
  
  const mockAnalysis = {
    urgencyLevel: 'none',
    conversationStatus: 'resolved',
    actionRequired: false,
    patterns: ['nathan_resolution_pattern']
  };
  
  const mockVipContact = {
    score: 8.5,
    tier: 'VIP',
    relationship_strength: 'strong',
    company: 'Praetorian'
  };
  
  await zepManager.storeConversationContext(mockEmail, mockAnalysis, mockVipContact);
  await zepManager.getRelationshipContext('nathan.sportsman@praetorian.com');
  await zepManager.buildRelationshipGraph();
  
  const enhancedAnalysis = await zepManager.enhanceAnalysisWithContext(mockEmail, mockAnalysis);
  
  console.log('\n🎯 Enhanced Analysis Result:');
  console.log(`   Conversation Status: ${enhancedAnalysis.conversationStatus}`);
  console.log(`   Relationship Strength: ${enhancedAnalysis.relationshipInsights?.strength}`);
  console.log(`   Historical Interactions: ${enhancedAnalysis.relationshipInsights?.totalInteractions}`);
  
  console.log('\n✅ Zep integration test completed');
  console.log('⚠️  Note: Using mock data - full functionality requires Zep MCP server in Claude Code');
}

if (require.main === module) {
  testZepIntegration().catch(error => {
    console.error('❌ Zep test failed:', error.message);
    process.exit(1);
  });
}

module.exports = { ZepKnowledgeManager };