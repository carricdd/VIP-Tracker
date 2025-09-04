/**
 * VIP Tracker - ClickUp Direct API Client
 * Direct API integration for task management and project tracking
 */

const axios = require('axios');

class ClickUpClient {
  constructor() {
    this.apiToken = process.env.CLICKUP_API_TOKEN || process.env.CLICKUP_API_KEY;
    this.baseURL = 'https://api.clickup.com/api/v2';
    
    if (!this.apiToken) {
      console.log('⚠️  ClickUp API token not found in environment');
      this.client = null;
      return;
    }

    try {
      this.client = axios.create({
        baseURL: this.baseURL,
        headers: {
          'Authorization': this.apiToken,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      });
      console.log('✅ ClickUp API client initialized');
    } catch (error) {
      console.error('❌ ClickUp API client initialization failed:', error.message);
      this.client = null;
    }
  }

  /**
   * Test ClickUp API connection
   */
  async testConnection() {
    if (!this.client) {
      return { connected: false, error: 'Client not initialized - missing API token' };
    }

    try {
      // Test with user info endpoint
      const response = await this.client.get('/user');
      
      console.log('✅ ClickUp API connection successful');
      return { 
        connected: true, 
        user: {
          id: response.data?.user?.id,
          username: response.data?.user?.username,
          email: response.data?.user?.email
        }
      };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.response?.data?.ECODE || error.message;
      console.error('❌ ClickUp API connection test failed:', errorMsg);
      return { connected: false, error: errorMsg };
    }
  }

  /**
   * Get ClickUp teams/workspaces
   */
  async getTeams() {
    if (!this.client) {
      return { teams: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get('/team');
      
      const teams = response.data?.teams?.map(team => ({
        id: team.id,
        name: team.name,
        color: team.color,
        avatar: team.avatar,
        members: team.members?.length || 0
      })) || [];

      console.log(`✅ Retrieved ${teams.length} ClickUp teams`);
      return { teams };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error('❌ ClickUp teams retrieval failed:', errorMsg);
      return { teams: [], error: errorMsg };
    }
  }

  /**
   * Get spaces for a team
   */
  async getSpaces(teamId) {
    if (!this.client) {
      return { spaces: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/team/${teamId}/space`);
      
      const spaces = response.data?.spaces?.map(space => ({
        id: space.id,
        name: space.name,
        color: space.color,
        private: space.private,
        taskCount: space.task_count
      })) || [];

      return { spaces };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Failed to get spaces for team ${teamId}:`, errorMsg);
      return { spaces: [], error: errorMsg };
    }
  }

  /**
   * Get folders for a space
   */
  async getFolders(spaceId) {
    if (!this.client) {
      return { folders: [], error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/space/${spaceId}/folder`);
      
      const folders = response.data?.folders?.map(folder => ({
        id: folder.id,
        name: folder.name,
        orderindex: folder.orderindex,
        taskCount: folder.task_count
      })) || [];

      return { folders };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Failed to get folders for space ${spaceId}:`, errorMsg);
      return { folders: [], error: errorMsg };
    }
  }

  /**
   * Get tasks with VIP context
   */
  async getTasks(listId, options = {}) {
    if (!this.client) {
      return { tasks: [], error: 'Client not initialized' };
    }

    try {
      const params = {
        archived: false,
        include_closed: options.includeClosed || false,
        order_by: options.orderBy || 'created',
        reverse: options.reverse || false,
        page: options.page || 0,
        ...options.customFields && { custom_fields: options.customFields }
      };

      const response = await this.client.get(`/list/${listId}/task`, { params });
      
      const tasks = response.data?.tasks?.map(task => ({
        id: task.id,
        name: task.name,
        description: task.description,
        status: task.status?.status || 'open',
        priority: this.mapPriority(task.priority),
        dueDate: task.due_date,
        assignees: task.assignees?.map(a => ({
          id: a.id,
          username: a.username,
          email: a.email
        })) || [],
        tags: task.tags?.map(t => t.name) || [],
        timeTracked: task.time_spent || 0,
        url: task.url,
        vipRelevance: this.calculateVIPRelevance(task)
      })) || [];

      return { tasks };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Failed to get tasks for list ${listId}:`, errorMsg);
      return { tasks: [], error: errorMsg };
    }
  }

  /**
   * Get task details by ID
   */
  async getTask(taskId) {
    if (!this.client) {
      return { task: null, error: 'Client not initialized' };
    }

    try {
      const response = await this.client.get(`/task/${taskId}`);
      const task = response.data;

      const taskData = {
        id: task.id,
        name: task.name,
        description: task.description,
        status: task.status?.status || 'open',
        priority: this.mapPriority(task.priority),
        dueDate: task.due_date,
        startDate: task.start_date,
        assignees: task.assignees?.map(a => ({
          id: a.id,
          username: a.username,
          email: a.email
        })) || [],
        tags: task.tags?.map(t => t.name) || [],
        timeTracked: task.time_spent || 0,
        timeEstimate: task.time_estimate || 0,
        url: task.url,
        customFields: task.custom_fields || [],
        subtasks: task.subtasks?.length || 0,
        dependencies: task.dependencies?.length || 0,
        vipRelevance: this.calculateVIPRelevance(task)
      };

      return { task: taskData };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Failed to get task ${taskId}:`, errorMsg);
      return { task: null, error: errorMsg };
    }
  }

  /**
   * Search tasks by text
   */
  async searchTasks(teamId, query, options = {}) {
    if (!this.client) {
      return { tasks: [], error: 'Client not initialized' };
    }

    try {
      const params = {
        team_id: teamId,
        query,
        include_closed: options.includeClosed || false,
        ...options.filters
      };

      const response = await this.client.get('/search/tasks', { params });
      
      const tasks = response.data?.tasks?.map(task => ({
        id: task.id,
        name: task.name,
        description: task.description,
        status: task.status?.status || 'open',
        priority: this.mapPriority(task.priority),
        url: task.url,
        list: {
          id: task.list?.id,
          name: task.list?.name
        },
        folder: {
          id: task.folder?.id,
          name: task.folder?.name
        },
        space: {
          id: task.space?.id,
          name: task.space?.name
        }
      })) || [];

      return { tasks };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Task search failed:`, errorMsg);
      return { tasks: [], error: errorMsg };
    }
  }

  /**
   * Get time tracking entries
   */
  async getTimeTracking(teamId, options = {}) {
    if (!this.client) {
      return { entries: [], error: 'Client not initialized' };
    }

    try {
      const params = {
        team_id: teamId,
        start_date: options.startDate,
        end_date: options.endDate,
        assignee: options.assignee,
        include_task_tags: true,
        include_location_names: true
      };

      const response = await this.client.get('/team/time_entries', { params });
      
      const entries = response.data?.data?.map(entry => ({
        id: entry.id,
        task: {
          id: entry.task?.id,
          name: entry.task?.name,
          url: entry.task?.url
        },
        user: {
          id: entry.user?.id,
          username: entry.user?.username
        },
        duration: entry.duration,
        start: entry.start,
        end: entry.end,
        description: entry.description,
        tags: entry.tags || []
      })) || [];

      return { entries };

    } catch (error) {
      const errorMsg = error.response?.data?.err || error.message;
      console.error(`❌ Failed to get time tracking:`, errorMsg);
      return { entries: [], error: errorMsg };
    }
  }

  /**
   * Map ClickUp priority to numeric scale
   */
  mapPriority(priority) {
    const priorityMap = {
      4: { value: 9.0, name: 'urgent' },
      3: { value: 7.5, name: 'high' },
      2: { value: 5.5, name: 'normal' },
      1: { value: 3.0, name: 'low' },
      null: { value: 5.0, name: 'none' }
    };

    return priorityMap[priority?.priority] || priorityMap[null];
  }

  /**
   * Calculate VIP relevance for a task
   */
  calculateVIPRelevance(task) {
    let score = 5.0;

    // Priority influence
    if (task.priority?.priority === 4) score += 3.0; // urgent
    else if (task.priority?.priority === 3) score += 2.0; // high
    else if (task.priority?.priority === 2) score += 1.0; // normal

    // Due date influence
    if (task.due_date) {
      const dueDate = new Date(parseInt(task.due_date));
      const now = new Date();
      const daysUntilDue = (dueDate - now) / (1000 * 60 * 60 * 24);
      
      if (daysUntilDue < 1) score += 2.5; // overdue/due today
      else if (daysUntilDue < 3) score += 2.0; // due soon
      else if (daysUntilDue < 7) score += 1.0; // due this week
    }

    // Tag influence (look for VIP-related tags)
    const vipTags = ['vip', 'client', 'urgent', 'critical', 'important'];
    task.tags?.forEach(tag => {
      if (vipTags.some(vipTag => tag.toLowerCase().includes(vipTag))) {
        score += 1.5;
      }
    });

    // Status influence
    if (task.status?.status === 'in progress') score += 0.5;

    return Math.min(10.0, Math.round(score * 10) / 10);
  }

  /**
   * Get project summary for VIP tracking
   */
  async getProjectSummary(teamId) {
    if (!this.client) {
      return { summary: null, error: 'Client not initialized' };
    }

    try {
      const teamsResult = await this.getTeams();
      if (teamsResult.error) {
        return { summary: null, error: teamsResult.error };
      }

      const team = teamsResult.teams.find(t => t.id === teamId) || teamsResult.teams[0];
      if (!team) {
        return { summary: null, error: 'No team found' };
      }

      const spacesResult = await this.getSpaces(team.id);
      if (spacesResult.error) {
        return { summary: null, error: spacesResult.error };
      }

      const summary = {
        team: team.name,
        totalSpaces: spacesResult.spaces.length,
        totalTasks: spacesResult.spaces.reduce((sum, space) => sum + (space.taskCount || 0), 0),
        spaces: spacesResult.spaces.map(space => ({
          name: space.name,
          tasks: space.taskCount,
          private: space.private
        }))
      };

      return { summary };

    } catch (error) {
      console.error('❌ Failed to get project summary:', error.message);
      return { summary: null, error: error.message };
    }
  }

  /**
   * Get connection status
   */
  isConnected() {
    return !!this.client;
  }

  /**
   * Get API rate limit status
   */
  async getRateLimitStatus() {
    if (!this.client) {
      return { status: null, error: 'Client not initialized' };
    }

    try {
      // Make a lightweight request to check headers
      const response = await this.client.get('/user');
      
      return {
        status: {
          remaining: response.headers['x-ratelimit-remaining'],
          limit: response.headers['x-ratelimit-limit'],
          reset: response.headers['x-ratelimit-reset']
        }
      };

    } catch (error) {
      return { status: null, error: error.message };
    }
  }
}

// Singleton instance
let clickupClient = null;

function getClickUpClient() {
  if (!clickupClient) {
    clickupClient = new ClickUpClient();
  }
  return clickupClient;
}

module.exports = { ClickUpClient, getClickUpClient };