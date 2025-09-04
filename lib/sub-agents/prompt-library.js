/**
 * VIP Tracker - Sub-Agent Prompt Library
 * Dynamic prompts for MCP-driven intelligent analysis
 */

class PromptLibrary {
  constructor() {
    this.agents = {
      priorityAgent: new PriorityAgent(),
      relationshipAgent: new RelationshipAgent(),
      patternAgent: new PatternAgent(),
      contextAgent: new ContextAgent(),
      actionAgent: new ActionAgent()
    };
  }
}

class PriorityAgent {
  constructor() {
    this.name = "Priority Assessment Agent";
    this.mcpServers = ["zep-cloud", "supabase"];
  }

  getPrompt(contact, graphContext) {
    return `
# Priority Assessment Agent

## Context
You are analyzing the priority level for contact: ${contact.email}
Use Zep graph database and Supabase history to determine dynamic priority.

## Current Graph Data
${JSON.stringify(graphContext, null, 2)}

## Assessment Instructions
1. Query Zep for contact relationship strength and interaction patterns
2. Check Supabase for recent email volume and response requirements
3. Apply user-defined priority modifiers:
   - Zoho communications: Always minimum priority (fuck zoho)
   - Steve Struthers: Important partner context (health recovery)
   - Coalition Cyber: Set to 3/10 baseline
   - Fernando Reiser: Tier 1 VIP (9.0)
   - Nathan Sportsman: VIP with resolution patterns (8.5)

## Dynamic Adjustments
- Recent interaction frequency: +/- 0.5
- Urgency indicators in content: +1.0
- Resolution patterns detected: -0.5
- Business value indicators: +/- 1.0

## Output Format
{
  "calculated_priority": number,
  "reasoning": "string",
  "modifiers_applied": ["list"],
  "recommended_actions": ["list"]
}
`;
  }
}

class RelationshipAgent {
  constructor() {
    this.name = "Relationship Intelligence Agent";
    this.mcpServers = ["zep-cloud"];
  }

  getPrompt(contact, interactionHistory) {
    return `
# Relationship Intelligence Agent

## Context
Analyze and update relationship graph for: ${contact.email}
Track relationship evolution, communication patterns, and business context.

## Relationship Tracking Instructions
1. Update Zep graph with latest interaction data
2. Assess relationship strength trajectory (strengthening/weakening/stable)
3. Identify communication style preferences
4. Track business context evolution

## Pattern Recognition
- Health/personal situations (Steve Struthers hospitalization)
- Communication style (Nathan's brief responses)
- Business cycles and project phases
- Response velocity patterns

## Graph Update Schema
{
  "relationship_strength": "strong|developing|weak",
  "communication_style": "personal|business|brief|detailed",
  "response_velocity": "immediate|fast|normal|slow",
  "business_context": "string describing current situation",
  "interaction_quality": number 1-10,
  "trajectory": "strengthening|stable|weakening"
}

Store this data in Zep as contact node attributes for future reference.
`;
  }
}

class PatternAgent {
  constructor() {
    this.name = "Communication Pattern Agent";
    this.mcpServers = ["zep-cloud"];
  }

  getPrompt(emailContent, contactHistory) {
    return `
# Communication Pattern Agent

## Context
Analyze communication patterns and extract behavioral signatures.
Email content: "${emailContent.subject}" from ${emailContent.from}

## Pattern Detection Rules
1. **Resolution Indicators**
   - Nathan Sportsman: "all good man", "thanks", "looks good" = conversation resolved
   - General: "thanks", "perfect", "sounds good" = likely resolved

2. **Urgency Escalation**  
   - "URGENT", "immediate", "ASAP" = high priority
   - Question marks + deadline = action required
   - Follow-up after no response = escalated urgency

3. **Money-Grab Detection**
   - Zoho patterns: "api limit", "upgrade", "billing", "credit limit"
   - Generic: "your account", "payment", "subscription"

4. **Health/Personal Context**
   - Steve Struthers: Hospital mentions, health recovery references
   - Personal challenges affecting business availability

## Analysis Output
{
  "patterns_detected": ["list of pattern types"],
  "resolution_indicators": boolean,
  "urgency_level": "none|low|medium|high|critical",
  "action_required": boolean,
  "communication_style": "string",
  "business_context_updates": ["list"]
}

Store pattern signatures in Zep for learning and future reference.
`;
  }
}

class ContextAgent {
  constructor() {
    this.name = "Business Context Agent";
    this.mcpServers = ["zep-cloud", "supabase"];
  }

  getPrompt(contact, businessIntelligence) {
    return `
# Business Context Agent

## Context
Extract and maintain business intelligence for: ${contact.email}
Update context understanding based on latest communications.

## Business Intelligence Extraction
1. **Project Status Updates**
   - Active projects and phases
   - Deliverable timelines
   - Success/failure indicators

2. **Partnership Evolution**
   - Coalition Cyber: Partnership value assessment
   - Trust levels and collaboration depth
   - Business outcome tracking

3. **Health/Availability Context**
   - Steve Struthers: Recovery progress and work availability
   - Team changes and coverage arrangements

4. **Financial/Contract Context**
   - Zoho: API usage and cost complaints (deprioritize)
   - Contract renewals and negotiations
   - Budget cycles and purchasing decisions

## Context Updates
Store in Zep graph:
- Current business situation
- Availability status
- Project engagement level
- Partnership value assessment
- Financial relationship health

This context feeds into priority calculations and response strategies.
`;
  }
}

class ActionAgent {
  constructor() {
    this.name = "Action Recommendation Agent";
    this.mcpServers = ["supabase"];
  }

  getPrompt(analysisResults, priorities) {
    return `
# Action Recommendation Agent

## Context
Based on complete VIP analysis, recommend specific actions and response strategies.

## Analysis Input
${JSON.stringify(analysisResults, null, 2)}

## Action Categories
1. **Immediate Response Required** (Priority 8+)
   - Fernando Reiser communications
   - Nathan Sportsman unresolved items
   - Steve Struthers health/business updates

2. **Scheduled Follow-up** (Priority 5-7)
   - Partnership development items
   - Project status requests

3. **Monitor Only** (Priority 3-4)
   - Coalition Cyber routine communications
   - Industry updates and newsletters

4. **Ignore/Deprioritize** (Priority 0-2)
   - Zoho billing and API limit notifications
   - Generic marketing communications

## Recommended Actions
Generate specific, actionable recommendations:
- Email response templates
- Meeting scheduling suggestions
- Follow-up timeline recommendations
- Escalation triggers

Store action history in Supabase for tracking and learning.
`;
  }
}

module.exports = { PromptLibrary, PriorityAgent, RelationshipAgent, PatternAgent, ContextAgent, ActionAgent };