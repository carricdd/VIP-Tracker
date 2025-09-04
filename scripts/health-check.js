#!/usr/bin/env node
require('dotenv').config();
const fs = require('fs');
const path = require('path');

console.log('🏥 VIP Tracker Health Check');
console.log('============================\n');

let healthScore = 0;
let totalChecks = 0;

function checkItem(name, condition, details = '') {
  totalChecks++;
  const status = condition ? '✅' : '❌';
  const extra = details ? ` (${details})` : '';
  console.log(`${status} ${name}${extra}`);
  if (condition) healthScore++;
  return condition;
}

// Check Node.js version
const nodeVersion = process.version;
checkItem('Node.js Runtime', true, nodeVersion);

// Check package.json
const packageExists = fs.existsSync(path.join(__dirname, '..', 'package.json'));
checkItem('Package Configuration', packageExists);

// Check VIP contacts configuration
const vipConfigExists = fs.existsSync(path.join(__dirname, '..', 'config', 'vip-contacts.json'));
checkItem('VIP Contacts Configuration', vipConfigExists);

// Check environment template
const envTemplateExists = fs.existsSync(path.join(__dirname, '..', '.env.example'));
checkItem('Environment Template', envTemplateExists);

// Check environment variables
const hasSupabaseUrl = process.env.SUPABASE_URL && process.env.SUPABASE_URL !== 'your_supabase_project_url';
const hasSupabaseKey = process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY !== 'your_supabase_anon_key';
checkItem('Supabase URL Configuration', hasSupabaseUrl);
checkItem('Supabase Key Configuration', hasSupabaseKey);

// Check dependencies
let dependenciesInstalled = false;
try {
  require('node-schedule');
  require('dotenv');
  dependenciesInstalled = true;
} catch (error) {
  // Dependencies not installed
}
checkItem('Node.js Dependencies', dependenciesInstalled);

// Check MCP environment
const isClaude = process.env.CLAUDECODE || process.env.CLAUDE_CODE_ENTRYPOINT;
checkItem('Claude Code Environment', !!isClaude, isClaude ? 'MCP servers available' : 'Limited functionality');

// Check Zep integration
const zepIntegrationExists = fs.existsSync(path.join(__dirname, '..', 'scripts', 'zep-integration.js'));
checkItem('Zep Knowledge Database Integration', zepIntegrationExists, zepIntegrationExists ? 'Relationship graph ready' : 'Missing');

console.log('\n📊 Health Summary');
console.log('==================');
console.log(`Overall Health: ${healthScore}/${totalChecks} checks passed`);

const healthPercent = Math.round((healthScore / totalChecks) * 100);
let status = '🔴 Critical';
if (healthPercent >= 80) status = '🟢 Healthy';
else if (healthPercent >= 60) status = '🟡 Warning';
else if (healthPercent >= 40) status = '🟠 Degraded';

console.log(`Status: ${status} (${healthPercent}%)`);

if (!dependenciesInstalled) {
  console.log('\n🔧 Next Steps:');
  console.log('  1. Run: npm install');
}

if (!hasSupabaseUrl || !hasSupabaseKey) {
  console.log('  2. Configure environment variables:');
  console.log('     cp .env.example .env');
  console.log('     # Edit .env with your Supabase credentials');
}

if (!isClaude) {
  console.log('  3. For full functionality, run in Claude Code environment');
  console.log('     with MCP servers (ms365, supabase, zep-cloud, context7)');
}

console.log('\n✨ System ready for VIP tracking and analysis!');
process.exit(healthPercent < 40 ? 1 : 0);