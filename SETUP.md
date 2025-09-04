# VIP Tracker API Branch - Complete Setup Guide
## Dependencies, Configuration, and Recovery Documentation

*Complete setup instructions for rebuilding the VIP Tracker business intelligence platform from scratch*

---

## 🎯 System Requirements

### **Runtime Environment**
- **Node.js**: v18.0+ (tested with v20.x)
- **npm**: v9.0+ (for package management)
- **Git**: For version control and branch management
- **Claude Code Environment**: For MCP server access (ms365, supabase integrations)

### **External Service Dependencies**
- **HubSpot CRM**: Private app with Contacts, Deals, and Companies scopes
- **Supabase**: Database for relationship graph and state management
- **Microsoft 365**: For email/calendar integration (optional but recommended)
- **Bank Statements**: CSV format (Chase banking format supported)

---

## 🏗️ Complete Installation Process

### **1. Repository Setup**
```bash
# Clone repository and switch to API branch
git clone [your-repository-url]
cd VIP-Tracker
git checkout API

# Verify branch and structure
git branch
ls -la
```

### **2. Node.js Dependencies Installation**
```bash
# Install all required packages
npm install

# Verify installation
npm list --depth=0
```

### **3. Environment Configuration**
```bash
# Copy environment template
cp .env.example .env

# Edit .env with your credentials (see Environment Variables section)
nano .env  # or use your preferred editor
```

### **4. Directory Structure Setup**
```bash
# Create necessary directories if missing
mkdir -p Statements
mkdir -p config
mkdir -p lib/database
mkdir -p lib/integrations  
mkdir -p lib/services
mkdir -p scripts

# Verify directory structure
tree -L 3
```

### **5. Initial System Test**
```bash
# Test all integrations
node scripts/test-all-integrations.js

# Run system health check
node scripts/health-check.js

# Generate first business intelligence report
node scripts/comprehensive-business-intelligence.js
```

---

## 📦 Dependencies Breakdown

### **Core Dependencies (package.json)**
```json
{
  "dependencies": {
    "dotenv": "^16.0.0",              // Environment variable management
    "axios": "^1.6.0",               // HTTP client for API calls
    "@supabase/supabase-js": "^2.0.0", // Supabase database client
    "csv-parser": "^3.0.0",          // CSV parsing for bank statements
    "node-schedule": "^2.1.0",       // Automated reporting schedules
    "uuid": "^9.0.0",                // Unique ID generation
    "lodash": "^4.17.21"             // Utility functions
  },
  "devDependencies": {
    "@types/node": "^20.0.0"         // Node.js type definitions
  }
}
```

### **MCP (Model Context Protocol) Servers**
*These are available only within Claude Code environment:*
- **ms365**: Microsoft 365 integration (emails, calendar, contacts)
- **supabase**: Database operations and queries
- **context7**: Additional context management (optional)

### **System Architecture Dependencies**
```
External Services:
├── HubSpot CRM API (v1 and v3 endpoints)
├── Supabase Database (PostgreSQL with real-time features)
├── Microsoft 365 Graph API (via MCP server)
└── Bank Statement CSV Files (Chase format)

Internal Dependencies:
├── Node.js Runtime Environment  
├── NPM Package Manager
├── Environment Variable System
└── File System Access (for CSV parsing)
```

---

## 🔐 Environment Variables Configuration

### **Complete .env File Template**
```bash
# =================================
# HUBSPOT CRM INTEGRATION
# =================================
HUBSPOT_API_KEY=pat-na1-your-private-app-token-here
# Get from: HubSpot → Settings → Integrations → Private Apps
# Required scopes: crm.objects.contacts.read, crm.objects.deals.read, crm.objects.companies.read

# =================================  
# SUPABASE DATABASE
# =================================
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
# Get from: Supabase Project → Settings → API

# =================================
# MICROSOFT 365 (Optional - for email/calendar)
# =================================
MICROSOFT_CLIENT_ID=your-azure-application-id
MICROSOFT_CLIENT_SECRET=your-azure-application-secret
MICROSOFT_TENANT_ID=your-azure-tenant-id
# Get from: Azure Portal → App Registrations

# =================================
# ADDITIONAL INTEGRATIONS (Future)
# =================================
CLICKUP_API_TOKEN=your-clickup-api-token
ZEP_API_KEY=your-zep-cloud-api-key
ZEP_PROJECT_ID=your-zep-project-id

# =================================
# SYSTEM CONFIGURATION
# =================================
NODE_ENV=development
LOG_LEVEL=info
```

### **Environment Variable Setup Instructions**

#### **HubSpot API Key**
1. Go to HubSpot → Settings → Integrations → Private Apps
2. Create new private app: "VIP Tracker Business Intelligence"
3. Add scopes:
   - `crm.objects.contacts.read`
   - `crm.objects.deals.read` 
   - `crm.objects.companies.read`
   - `crm.objects.deals.write` (for status updates)
4. Copy the generated token to `HUBSPOT_API_KEY`

#### **Supabase Configuration**
1. Create new Supabase project at https://supabase.com
2. Go to Project Settings → API
3. Copy "Project URL" to `SUPABASE_URL`
4. Copy "anon public" key to `SUPABASE_ANON_KEY`

#### **Microsoft 365 Setup (Optional)**
1. Azure Portal → App Registrations → New registration
2. Add API permissions:
   - Microsoft Graph → Mail.Read
   - Microsoft Graph → Calendars.Read
   - Microsoft Graph → Contacts.Read
3. Generate client secret
4. Copy Application ID, Secret, and Tenant ID

---

## 🗄️ Database Schema Setup

### **Supabase Database Tables**
The system uses the following database structure:

```sql
-- Application state management (prevents context loss)
CREATE TABLE app_state (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  state_key TEXT NOT NULL,
  category TEXT NOT NULL,
  parsed_value JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  version TEXT DEFAULT '1.0'
);

-- Relationship graph: Contacts
CREATE TABLE contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  title TEXT,
  tier TEXT DEFAULT 'standard',
  priority INTEGER DEFAULT 5,
  relationship_strength TEXT DEFAULT 'neutral',
  total_deal_value DECIMAL DEFAULT 0,
  last_interaction TIMESTAMPTZ,
  hubspot_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Relationship graph: Companies  
CREATE TABLE companies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  domain TEXT,
  industry TEXT,
  employees INTEGER,
  relationship_type TEXT DEFAULT 'prospect',
  hubspot_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CRM Deals integration
CREATE TABLE deals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_id UUID REFERENCES contacts(id),
  company_id UUID REFERENCES companies(id),
  amount DECIMAL NOT NULL,
  stage TEXT NOT NULL,
  close_date DATE,
  deal_name TEXT NOT NULL,
  deal_type TEXT DEFAULT 'services',
  hubspot_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Financial reconciliation
CREATE TABLE bank_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  amount DECIMAL NOT NULL,
  description TEXT NOT NULL,
  company_extracted TEXT,
  payment_type TEXT, -- 'wire', 'ach', 'check'
  transaction_id TEXT UNIQUE,
  source_file TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payment matching
CREATE TABLE payment_matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id UUID REFERENCES bank_transactions(id),
  deal_id UUID REFERENCES deals(id),
  contact_id UUID REFERENCES contacts(id),
  match_confidence DECIMAL DEFAULT 0,
  match_type TEXT, -- 'exact', 'fuzzy', 'manual'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Multi-contract tracking
CREATE TABLE client_contracts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_email TEXT NOT NULL,
  contract_id TEXT NOT NULL,
  contract_type TEXT NOT NULL, -- 'hourly', 'fixed_price', 'consulting'
  amount DECIMAL,
  status TEXT DEFAULT 'active',
  description TEXT,
  work_order_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_email, contract_id)
);

-- Create indexes for performance
CREATE INDEX idx_contacts_email ON contacts(email);
CREATE INDEX idx_contacts_hubspot_id ON contacts(hubspot_id);
CREATE INDEX idx_deals_hubspot_id ON deals(hubspot_id);
CREATE INDEX idx_transactions_date ON bank_transactions(date);
CREATE INDEX idx_app_state_key ON app_state(state_key, category);
```

### **Database Setup Script**
```bash
# Run database setup (creates tables and indexes)
node scripts/setup-relationship-tables.js

# Verify database setup
node scripts/test-relationship-graph.js
```

---

## 📁 File System Structure

### **Complete Directory Layout**
```
VIP-Tracker/
├── .env                           # Environment variables (NOT in Git)
├── .env.example                   # Environment template
├── .gitignore                     # Git ignore rules
├── README.md                      # Main documentation
├── SETUP.md                       # This setup guide
├── CLAUDE.md                      # Claude Code system state
├── package.json                   # Node.js dependencies
├── package-lock.json              # Dependency lock file
│
├── config/
│   └── vip-contacts.json          # VIP contact configuration
│
├── lib/
│   ├── database/
│   │   ├── supabase-client.js          # Database connectivity
│   │   ├── relationship-graph.js       # Contact/company relationships
│   │   └── application-state.js        # System state management
│   ├── integrations/
│   │   ├── hubspot-client.js           # HubSpot CRM integration
│   │   ├── clickup-client.js           # Task management (future)
│   │   └── zep-cloud-client.js         # Knowledge base (legacy)
│   ├── services/
│   │   ├── financial-reconciliation.js # Bank statement processing
│   │   ├── multi-contract-reconciliation.js # Complex client tracking
│   │   ├── project-intelligence.js     # Business intelligence engine
│   │   └── hubspot-graph-sync.js       # CRM synchronization
│   └── sub-agents/
│       ├── mcp-agent-orchestrator.js   # MCP server coordination
│       ├── mcp-connector.js            # MCP connection management
│       └── prompt-library.js           # Reusable prompts
│
├── scripts/
│   ├── comprehensive-business-intelligence.js # Main BI dashboard
│   ├── financial-reconciliation-demo.js       # Payment reconciliation
│   ├── automated-business-reporting.js        # Scheduled reports
│   ├── lifescan-multi-contract-analysis.js   # Multi-contract example
│   ├── hubspot-graph-integration.js          # CRM integration
│   ├── test-all-integrations.js              # System testing
│   ├── health-check.js                       # System health
│   ├── setup-relationship-tables.js          # Database setup
│   └── [25+ other specialized scripts]
│
└── Statements/                   # Bank statements (NOT in Git)
    ├── Chase5737_Activity_20250831.CSV    # Example bank statement
    └── [other CSV files]
```

### **Critical Files Description**
- **`.env`**: Contains all API keys and credentials (NEVER commit to Git)
- **`config/vip-contacts.json`**: VIP contact scoring and priority rules
- **`lib/services/project-intelligence.js`**: Core business intelligence engine
- **`scripts/comprehensive-business-intelligence.js`**: Main dashboard generator
- **`Statements/`**: Bank statement CSV files for financial reconciliation

---

## 🔄 Complete Recovery Process

### **Scenario: Complete System Rebuild**
If you need to recreate the system from scratch:

#### **1. Environment Recovery**
```bash
# Set up new environment
mkdir VIP-Tracker-Recovery
cd VIP-Tracker-Recovery

# Clone and switch to API branch
git clone [repository-url] .
git checkout API

# Install dependencies
npm install

# Restore environment variables
cp .env.example .env
# Edit .env with saved credentials
```

#### **2. Database Recovery**
```bash
# Create new Supabase project if needed
# Update SUPABASE_URL and SUPABASE_ANON_KEY in .env

# Setup database schema
node scripts/setup-relationship-tables.js

# Import any backup data if available
node scripts/hubspot-graph-integration.js  # Re-sync from HubSpot
```

#### **3. Configuration Recovery**
```bash
# Restore VIP contact configuration
# Edit config/vip-contacts.json with your VIP contacts

# Re-populate bank statements
# Place CSV files in Statements/ directory

# Test system integration
node scripts/test-all-integrations.js
```

#### **4. Validation and Testing**
```bash
# Run comprehensive system test
node scripts/health-check.js

# Generate business intelligence report
node scripts/comprehensive-business-intelligence.js

# Test financial reconciliation
node scripts/financial-reconciliation-demo.js
```

### **Data Recovery Sources**
1. **HubSpot CRM**: Contact and deal data can be re-imported
2. **Bank Statements**: CSV files should be backed up separately
3. **Supabase Database**: Application state and relationship graph
4. **Environment Variables**: Store securely in password manager

---

## 🧪 Testing and Validation

### **System Health Validation**
```bash
# Complete integration test suite
node scripts/test-all-integrations.js

# Individual component tests
node scripts/test-relationship-graph.js
node scripts/test-supabase-client.js
node scripts/financial-validation-summary.js

# Multi-contract system test
node scripts/lifescan-multi-contract-analysis.js
```

### **Expected Test Results**
```
✅ HubSpot API client initialized
✅ Supabase client initialized  
✅ Relationship Graph initialized (Supabase-based)
✅ Application State Manager initialized
✅ Financial Reconciliation System initialized
✅ Multi-Contract Reconciliation System initialized
✅ Project Intelligence system operational
✅ Automated Business Reporting ready
```

### **Troubleshooting Common Issues**

#### **HubSpot Connection Issues**
```bash
# Test HubSpot connectivity
curl -H "Authorization: Bearer $HUBSPOT_API_KEY" \
     "https://api.hubapi.com/contacts/v1/lists/all/contacts/all?count=1"

# Verify permissions in HubSpot private app settings
```

#### **Supabase Connection Issues**
```bash
# Test Supabase connectivity
node -e "const { createClient } = require('@supabase/supabase-js'); 
         const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
         console.log('Supabase client created successfully');"
```

#### **Bank Statement Processing Issues**
```bash
# Debug CSV parsing
node scripts/debug-lifescan-payments.js

# Verify CSV format
head -5 Statements/your-statement.csv
```

---

## 📊 Production Deployment Considerations

### **Environment-Specific Configuration**
```bash
# Production environment variables
NODE_ENV=production
LOG_LEVEL=warn
RATE_LIMIT_ENABLED=true
CACHE_ENABLED=true

# Development environment
NODE_ENV=development  
LOG_LEVEL=debug
RATE_LIMIT_ENABLED=false
```

### **Security Considerations**
- All API keys stored in environment variables (never in code)
- Bank statement CSV files excluded from version control
- Supabase Row Level Security (RLS) policies for data protection
- HTTPS required for all external API communications

### **Scalability Planning**
- Database connection pooling for high-volume operations
- API rate limiting for external service calls
- Horizontal scaling capability with multiple Node.js instances
- Stateless architecture enables load balancing

---

## 🎯 Migration and Backup Strategy

### **Regular Backup Requirements**
1. **Environment Variables**: Store in secure password manager
2. **Database Schema**: Export Supabase schema regularly
3. **VIP Contact Configuration**: Version control `config/vip-contacts.json`
4. **Bank Statements**: Secure offline backup of CSV files
5. **Application State**: Supabase app_state table contains system memory

### **Migration Checklist**
- [ ] Export all environment variables
- [ ] Backup Supabase database (schema + data)
- [ ] Archive bank statement CSV files
- [ ] Document any custom VIP contact configurations
- [ ] Test complete recovery process in new environment
- [ ] Validate all integrations work in new environment
- [ ] Run complete business intelligence report generation

---

**This setup guide ensures complete system recovery and replication. The VIP Tracker API branch represents a production-ready business intelligence platform with comprehensive documentation for maintenance, recovery, and scaling.**