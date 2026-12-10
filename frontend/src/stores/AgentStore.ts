import { makeAutoObservable, runInAction } from 'mobx';
import type { ChatMessage, AgentPlan, AgentAction, ToolInfo } from '../types/chat';
import { parseService } from '../services/ParseService';

export type AgentPhase = 
  | 'idle' 
  | 'thinking' 
  | 'planning' 
  | 'confirming' 
  | 'implementing' 
  | 'awaiting_approval'
  | 'continuing' 
  | 'done'
  | 'error'
  | 'stopped';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
}

// Queue item representing a tool to be executed
export interface QueueItem {
  id: string;           // Unique ID (matches message ID)
  tool: string;         // Tool name
  params: Record<string, any>;
  description: string;
  messageId: string;    // Reference to the ChatMessage
  status: 'queued' | 'pending' | 'executing' | 'executed' | 'failed' | 'cancelled';
}

// Tools that auto-execute without user approval
const READ_TOOLS = [
  'get_app_context', 'get_component_reference', 'get_expo_plugin_reference', 
  'get_app_logs', 'get_dokku_logs', 'build_check', 'lint_code', 'clear_app_logs',
  // Database inspection tools
  'get_database_schema', 'query_database',
  // UI interaction tools (no data changes)
  'select_screen', 'refresh_iframe', 'wait', 'take_screenshot', 'get_device_info',
  // DISABLED: Context management (agent should not be able to reset its own context)
  // 'reset_context',
];

// Tools that ALWAYS require user approval, regardless of auto-confirm setting
const MANDATORY_APPROVAL_TOOLS = [
  'request_human_action',
];

class AgentStore {
  // Panel state
  isOpen = false;

  // Messages (separate from input for performance)
  messages: ChatMessage[] = [];
  hasMoreMessages = false;
  isLoadingMore = false;
  oldestMessageDate: Date | null = null;

  // Input state (isolated to prevent full re-renders)
  input = '';

  // Pending images (before sending)
  pendingImages: { file: File; preview: string }[] = [];

  // Loading states
  isLoading = false;
  isExecutingActions = false;

  // Agent state
  phase: AgentPhase = 'idle';
  currentPlan: AgentPlan | null = null;
  pendingActions: AgentAction[] = [];
  executingActionIndex = -1;
  totalActionsExecuted = 0;
  workStartedAt: number | null = null;

  // === NEW: Dedicated Tool Queue ===
  toolQueue: QueueItem[] = [];
  isProcessingQueue = false;

  // Tool approval state
  pendingToolCall: ChatMessage | null = null;
  currentActionIndex = 0;
  totalActions = 0;
  autoConfirm = true;

  // Cancellation
  abortController: AbortController | null = null;
  isStopped = false;

  // Model selection
  availableModels: ModelOption[] = [];
  selectedModelId = '';
  isLoadingModels = false;

  constructor() {
    makeAutoObservable(this);
    this.loadPanelState();
  }

  // Check if a tool auto-executes (no approval needed)
  isReadTool(toolName: string): boolean {
    return READ_TOOLS.includes(toolName);
  }

  // Check if a tool ALWAYS requires approval (regardless of auto-confirm)
  requiresMandatoryApproval(toolName: string): boolean {
    return MANDATORY_APPROVAL_TOOLS.includes(toolName);
  }

  // === Queue Management Methods ===

  // Add items to the queue (maintains order)
  enqueueTools(items: Omit<QueueItem, 'status'>[]) {
    const newItems = items.map((item, index) => ({
      ...item,
      // First item is 'pending' if queue is empty, else 'queued'
      status: (this.toolQueue.length === 0 && index === 0) ? 'pending' : 'queued',
    } as QueueItem));
    this.toolQueue.push(...newItems);
  }

  // Get the current pending item (first non-completed item)
  get currentQueueItem(): QueueItem | null {
    return this.toolQueue.find(item => 
      item.status === 'pending' || item.status === 'executing'
    ) || null;
  }

  // Get remaining queued items
  get remainingQueueItems(): QueueItem[] {
    return this.toolQueue.filter(item => item.status === 'queued');
  }

  // Update queue item status
  updateQueueItemStatus(id: string, status: QueueItem['status']) {
    const item = this.toolQueue.find(i => i.id === id);
    if (item) {
      item.status = status;
    }
  }

  // Promote next queued item to pending
  promoteNextInQueue(): QueueItem | null {
    const nextItem = this.toolQueue.find(item => item.status === 'queued');
    if (nextItem) {
      nextItem.status = 'pending';
      return nextItem;
    }
    return null;
  }

  // Cancel all remaining items in queue
  cancelRemainingQueue(): string[] {
    const cancelledTools: string[] = [];
    for (const item of this.toolQueue) {
      if (item.status === 'queued' || item.status === 'pending') {
        item.status = 'cancelled';
        cancelledTools.push(item.tool);
      }
    }
    return cancelledTools;
  }

  // Clear the queue
  clearQueue() {
    this.toolQueue = [];
    this.isProcessingQueue = false;
  }

  // Check if queue has pending work
  get hasQueuedWork(): boolean {
    return this.toolQueue.some(item => 
      item.status === 'queued' || item.status === 'pending'
    );
  }

  // Panel visibility
  private loadPanelState() {
    try {
      const savedOpen = localStorage.getItem('chatPanelOpen');
      if (savedOpen !== null) {
        this.isOpen = savedOpen === 'true';
      }
    } catch (error) {
      console.error('Failed to load chat panel state:', error);
    }
  }

  private savePanelState() {
    try {
      localStorage.setItem('chatPanelOpen', this.isOpen.toString());
    } catch (error) {
      console.error('Failed to save chat panel state:', error);
    }
  }

  toggle() {
    this.isOpen = !this.isOpen;
    this.savePanelState();
  }

  close() {
    this.isOpen = false;
    this.savePanelState();
  }

  open() {
    this.isOpen = true;
    this.savePanelState();
  }

  // Input (isolated for performance)
  setInput(value: string) {
    this.input = value;
  }

  clearInput() {
    this.input = '';
  }

  // Add image to pending images
  addPendingImage(file: File) {
    const preview = URL.createObjectURL(file);
    this.pendingImages.push({ file, preview });
  }

  // Remove image from pending images
  removePendingImage(index: number) {
    const img = this.pendingImages[index];
    URL.revokeObjectURL(img.preview);
    this.pendingImages.splice(index, 1);
  }

  // Clear all pending images
  clearPendingImages() {
    this.pendingImages.forEach(img => URL.revokeObjectURL(img.preview));
    this.pendingImages = [];
  }

  // Messages
  setMessages(messages: ChatMessage[]) {
    this.messages = messages;
  }

  addMessage(message: ChatMessage) {
    this.messages.push(message);
  }

  prependMessages(messages: ChatMessage[]) {
    this.messages = [...messages, ...this.messages];
    if (messages.length > 0) {
      this.oldestMessageDate = messages[0].createdAt;
    }
  }

  clearMessages() {
    this.messages = [];
  }

  // Loading states
  setLoading(loading: boolean) {
    this.isLoading = loading;
  }

  setIsLoadingMore(loading: boolean) {
    this.isLoadingMore = loading;
  }

  setHasMoreMessages(hasMore: boolean) {
    this.hasMoreMessages = hasMore;
  }

  setOldestMessageDate(date: Date | null) {
    this.oldestMessageDate = date;
  }

  // Agent state
  setPhase(phase: AgentPhase) {
    this.phase = phase;
  }

  setCurrentPlan(plan: AgentPlan | null) {
    this.currentPlan = plan;
  }

  setPendingActions(actions: AgentAction[]) {
    this.pendingActions = actions;
    this.executingActionIndex = -1;
  }

  setExecutingActionIndex(index: number) {
    this.executingActionIndex = index;
  }

  updateActionStatus(actionId: string, status: 'pending' | 'executing' | 'completed' | 'error', error?: string) {
    const action = this.pendingActions.find(a => a.id === actionId);
    if (action) {
      action.status = status;
      if (error) {
        action.error = error;
      }
    }
  }

  setIsExecutingActions(executing: boolean) {
    this.isExecutingActions = executing;
  }

  incrementActionsExecuted(count: number = 1) {
    this.totalActionsExecuted += count;
  }

  clearAgentState() {
    this.currentPlan = null;
    this.pendingActions = [];
    this.executingActionIndex = -1;
    this.isExecutingActions = false;
    this.phase = 'idle';
    this.totalActionsExecuted = 0;
    this.workStartedAt = null;
    // Clear the queue
    this.clearQueue();
  }

  startWork() {
    this.workStartedAt = Date.now();
  }

  // Model selection
  setAvailableModels(models: ModelOption[]) {
    this.availableModels = models;
  }

  setSelectedModelId(modelId: string) {
    this.selectedModelId = modelId;
  }

  setIsLoadingModels(loading: boolean) {
    this.isLoadingModels = loading;
  }

  // Tool approval
  setPendingToolCall(message: ChatMessage | null) {
    this.pendingToolCall = message;
    if (message) {
      this.phase = 'awaiting_approval';
    }
  }

  setProgress(current: number, total: number) {
    this.currentActionIndex = current;
    this.totalActions = total;
  }

  setAutoConfirm(value: boolean) {
    this.autoConfirm = value;
  }

  // Stop functionality - cancels current operation and all queued items
  // Returns the list of cancelled tool names for notification
  stop(): string[] {
    this.isStopped = true;
    if (this.abortController) {
      this.abortController.abort();
    }
    
    // Cancel all remaining queue items
    const cancelledTools = this.cancelRemainingQueue();
    
    this.phase = 'stopped';
    this.pendingToolCall = null;
    this.isLoading = false;
    this.isExecutingActions = false;
    this.isProcessingQueue = false;
    
    return cancelledTools;
  }

  setAbortController(controller: AbortController | null) {
    this.abortController = controller;
  }

  resetStopped() {
    this.isStopped = false;
  }

  // Message persistence
  async loadMessages(appId: string): Promise<void> {
    try {
      const response = await parseService.getChatMessages(appId, 100);
      runInAction(() => {
        this.messages = response.messages.map(msg => ({
          ...msg,
          type: msg.type || 'text',
        })) as ChatMessage[];
        
        // Set pagination state
        this.hasMoreMessages = response.hasMore || false;
        if (this.messages.length > 0) {
          this.oldestMessageDate = new Date(this.messages[0].createdAt);
        }
      });
    } catch (error) {
      console.error('Failed to load chat messages:', error);
    }
  }

  async saveMessage(appId: string, message: Omit<ChatMessage, 'id' | 'createdAt'>): Promise<ChatMessage | null> {
    try {
      const saved = await parseService.saveChatMessage(appId, {
        role: message.role,
        content: message.content,
        type: message.type,
        tool: message.tool,
        plan: message.plan,
        actions: message.actions,
        toolCalls: message.toolCalls,
      });
      
      const newMessage: ChatMessage = {
        id: saved.id,
        role: saved.role as ChatMessage['role'],
        content: saved.content,
        type: (saved.type || 'text') as ChatMessage['type'],
        tool: saved.tool,
        createdAt: new Date(saved.createdAt),
      };
      
      runInAction(() => {
        this.messages.push(newMessage);
      });
      
      return newMessage;
    } catch (error) {
      console.error('Failed to save chat message:', error);
      return null;
    }
  }

  async updateMessage(messageId: string, updates: { tool?: ToolInfo; content?: string }): Promise<void> {
    try {
      // Stringify tool result to avoid MongoDB issues with dot-notation keys (e.g., "Card.Title")
      const sanitizedUpdates = { ...updates };
      if (sanitizedUpdates.tool?.result && typeof sanitizedUpdates.tool.result === 'object') {
        sanitizedUpdates.tool = {
          ...sanitizedUpdates.tool,
          result: JSON.stringify(sanitizedUpdates.tool.result),
        };
      }
      
      await parseService.updateChatMessage(messageId, sanitizedUpdates);
      
      runInAction(() => {
        const index = this.messages.findIndex(m => m.id === messageId);
        if (index !== -1) {
          if (updates.tool) {
            this.messages[index].tool = updates.tool;
          }
          if (updates.content !== undefined) {
            this.messages[index].content = updates.content;
          }
        }
      });
    } catch (error) {
      console.error('Failed to update chat message:', error);
    }
  }

  async clearAllMessages(appId: string): Promise<void> {
    try {
      await parseService.clearChatMessages(appId);
      runInAction(() => {
        this.messages = [];
      });
    } catch (error) {
      console.error('Failed to clear chat messages:', error);
    }
  }

  // Get status text for UI
  getStatusText(): string {
    switch (this.phase) {
      case 'thinking':
        return 'Thinking...';
      case 'planning':
        return 'Planning...';
      case 'implementing': {
        const executed = this.toolQueue.filter(t => t.status === 'executed' || t.status === 'failed').length;
        const total = this.toolQueue.length;
        if (total > 0) {
          return `Implementing... (${executed + 1}/${total})`;
        }
        return 'Implementing...';
      }
      case 'awaiting_approval': {
        const pending = this.currentQueueItem;
        const remaining = this.remainingQueueItems.length;
        if (pending && remaining > 0) {
          return `Approval needed (${remaining} more in queue)`;
        }
        return 'Waiting for approval';
      }
      case 'continuing':
        return 'Continuing...';
      case 'done':
        return 'Done';
      case 'error':
        return 'Error';
      case 'stopped':
        return 'Stopped';
      default:
        return '';
    }
  }

  // Check if stop button should be shown
  get showStopButton(): boolean {
    return ['thinking', 'planning', 'implementing', 'awaiting_approval', 'continuing'].includes(this.phase);
  }

  // Check if input should be disabled
  get inputDisabled(): boolean {
    return ['thinking', 'planning', 'implementing', 'awaiting_approval', 'continuing'].includes(this.phase);
  }
}

export const agentStore = new AgentStore();
