/**
 * Parse Cloud Code - Main Entry Point
 * This file loads all cloud hooks and functions
 */

// Load hooks
import './hooks/user';
import './hooks/app';
import './hooks/dataStore';
import './hooks/customComponent';
import './hooks/agentUsage';

// Load agents (ordo-builder, ordo-planner)
import './agents';

// Load functions
import './functions/ai';
import './functions/snapshot';
import './functions/deployment';
import './functions/permissions';
import './functions/editor';
import './functions/dataStore';
import './functions/coupon';
import './functions/screenshot';
import './functions/template';
import './functions/icons';

// Load jobs
import './jobs/deployment';
import './jobs/admin';

console.log('Parse Cloud Code loaded successfully');

