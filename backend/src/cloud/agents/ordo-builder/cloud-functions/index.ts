/**
 * Ordo Builder - Cloud Functions
 * Import all cloud functions to register them with Parse
 */

/// <reference path="../../../types.d.ts" />

// Import all cloud functions
import './agentGetSession';
import './agentChat';
import './agentContinue';
import './agentClearSession';
import './getAvailableModels';
import './getAgentConfig';
import './setPreferredModel';
import './getComponentReference';
import './getExpoPluginReference';
import './agentGetAppLogs';
import './agentGetDokkuLogs';
import './agentBuildCheck';
import './agentLint';
import './agentGetDatabaseSchema';
import './agentQueryDatabase';
import './agentGetNavigationMap';
import './saveChatMessage';
import './getChatMessages';
import './updateChatMessage';
import './clearChatMessages';
import './agentMemory';

console.log('Ordo Builder cloud functions loaded');

