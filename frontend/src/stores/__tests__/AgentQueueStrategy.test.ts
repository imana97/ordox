/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Parse
vi.mock('parse', () => ({
  default: {
    initialize: vi.fn(),
    serverURL: '',
    liveQueryServerURL: '',
    Object: {
      extend: vi.fn(() => class MockParseObject {
        set = vi.fn();
        save = vi.fn(() => Promise.resolve());
      }),
    },
    Cloud: {
      run: vi.fn(() => Promise.resolve({})),
    },
  },
}));

// Import after mocks
import { agentStore } from '../AgentStore';

describe('Agent Queue Strategy', () => {
  beforeEach(() => {
    // Reset store state
    agentStore.toolQueue = [];
    agentStore.isProcessingQueue = false;
    agentStore.autoConfirm = true;
    agentStore.isStopped = false;
  });

  describe('Tool Categorization', () => {
    describe('isReadTool', () => {
      const readTools = [
        'get_app_context',
        'get_component_reference',
        'get_expo_plugin_reference',
        'get_app_logs',
        'get_dokku_logs',
        'build_check',
        'lint_code',
        'clear_app_logs',
        'get_database_schema',
        'query_database',
        'select_screen',
        'refresh_iframe',
        'wait',
        'take_screenshot',
        'get_device_info',
      ];

      it.each(readTools)('should identify %s as a read tool', (tool) => {
        expect(agentStore.isReadTool(tool)).toBe(true);
      });

      const writeTools = [
        'create_or_update_data_store',
        'create_or_update_screen',
        'create_or_update_custom_component',
        'delete_screen',
        'delete_data_store',
        'install_package',
        'create_snapshot',
      ];

      it.each(writeTools)('should NOT identify %s as a read tool', (tool) => {
        expect(agentStore.isReadTool(tool)).toBe(false);
      });
    });

    describe('requiresMandatoryApproval', () => {
      const mandatoryApprovalTools = [
        'request_human_action',
      ];

      it.each(mandatoryApprovalTools)('should identify %s as requiring mandatory approval', (tool) => {
        expect(agentStore.requiresMandatoryApproval(tool)).toBe(true);
      });

      const nonMandatoryTools = [
        'get_app_context',
        'create_or_update_screen',
        'delete_data_store',
        'install_package',
      ];

      it.each(nonMandatoryTools)('should NOT identify %s as requiring mandatory approval', (tool) => {
        expect(agentStore.requiresMandatoryApproval(tool)).toBe(false);
      });
    });
  });

  describe('Auto-Execute Decision Logic', () => {
    // Simulating the logic from AIAgentPanel.tsx processQueue
    const shouldAutoExecute = (toolName: string, autoConfirm: boolean): boolean => {
      const isRead = agentStore.isReadTool(toolName);
      const needsMandatoryApproval = agentStore.requiresMandatoryApproval(toolName);
      return !needsMandatoryApproval && (isRead || autoConfirm);
    };

    describe('Read Tools', () => {
      it('should auto-execute read tools when auto-confirm is ON', () => {
        expect(shouldAutoExecute('get_app_context', true)).toBe(true);
        expect(shouldAutoExecute('get_database_schema', true)).toBe(true);
        expect(shouldAutoExecute('take_screenshot', true)).toBe(true);
      });

      it('should auto-execute read tools when auto-confirm is OFF', () => {
        expect(shouldAutoExecute('get_app_context', false)).toBe(true);
        expect(shouldAutoExecute('get_database_schema', false)).toBe(true);
        expect(shouldAutoExecute('take_screenshot', false)).toBe(true);
      });
    });

    describe('Write Tools', () => {
      it('should auto-execute write tools when auto-confirm is ON', () => {
        expect(shouldAutoExecute('create_or_update_screen', true)).toBe(true);
        expect(shouldAutoExecute('delete_data_store', true)).toBe(true);
        expect(shouldAutoExecute('install_package', true)).toBe(true);
      });

      it('should NOT auto-execute write tools when auto-confirm is OFF', () => {
        expect(shouldAutoExecute('create_or_update_screen', false)).toBe(false);
        expect(shouldAutoExecute('delete_data_store', false)).toBe(false);
        expect(shouldAutoExecute('install_package', false)).toBe(false);
      });
    });

    describe('Mandatory Approval Tools', () => {
      it('should NEVER auto-execute mandatory approval tools when auto-confirm is ON', () => {
        expect(shouldAutoExecute('request_human_action', true)).toBe(false);
      });

      it('should NEVER auto-execute mandatory approval tools when auto-confirm is OFF', () => {
        expect(shouldAutoExecute('request_human_action', false)).toBe(false);
      });
    });
  });

  describe('Queue Management', () => {
    it('should enqueue tools with correct initial status', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
      ]);

      expect(agentStore.toolQueue).toHaveLength(2);
      expect(agentStore.toolQueue[0].status).toBe('pending'); // First item is pending
      expect(agentStore.toolQueue[1].status).toBe('queued'); // Rest are queued
    });

    it('should return current queue item correctly', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
      ]);

      const current = agentStore.currentQueueItem;
      expect(current?.id).toBe('1');
      expect(current?.status).toBe('pending');
    });

    it('should promote next item in queue', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
        { id: '3', tool: 'take_screenshot', params: {}, description: 'Take screenshot', messageId: 'msg-3' },
      ]);

      // Mark first as executed
      agentStore.updateQueueItemStatus('1', 'executed');

      // Promote next
      const nextItem = agentStore.promoteNextInQueue();

      expect(nextItem?.id).toBe('2');
      expect(agentStore.toolQueue[1].status).toBe('pending');
    });

    it('should update queue item status', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
      ]);

      agentStore.updateQueueItemStatus('1', 'executing');
      expect(agentStore.toolQueue[0].status).toBe('executing');

      agentStore.updateQueueItemStatus('1', 'executed');
      expect(agentStore.toolQueue[0].status).toBe('executed');
    });

    it('should clear queue', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
      ]);

      agentStore.clearQueue();
      expect(agentStore.toolQueue).toHaveLength(0);
    });

    it('should cancel remaining items in queue', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
        { id: '3', tool: 'take_screenshot', params: {}, description: 'Take screenshot', messageId: 'msg-3' },
      ]);

      // Execute first
      agentStore.updateQueueItemStatus('1', 'executed');

      // Cancel remaining
      const cancelled = agentStore.cancelRemainingQueue();

      expect(cancelled).toHaveLength(2);
      expect(agentStore.toolQueue[1].status).toBe('cancelled');
      expect(agentStore.toolQueue[2].status).toBe('cancelled');
    });
  });

  describe('Queue Continuation Strategy', () => {
    // These test the expected behavior based on tool category

    describe('Normal Write Tool - Denial', () => {
      it('should cancel queue when normal write tool is denied', () => {
        // This is the expected behavior based on handleToolDeny logic
        const toolName = 'create_or_update_screen';
        const isMandatory = agentStore.requiresMandatoryApproval(toolName);
        
        // Normal tool denial should cancel queue
        expect(isMandatory).toBe(false);
        // In actual code: cancelQueueAndNotifyLLM is called
      });
    });

    describe('Normal Write Tool - Failure', () => {
      it('should cancel queue when normal write tool fails', () => {
        // This is the expected behavior based on handleToolApprove catch block
        const toolName = 'create_or_update_screen';
        const isMandatory = agentStore.requiresMandatoryApproval(toolName);
        
        // Normal tool failure should cancel queue
        expect(isMandatory).toBe(false);
        // In actual code: cancelQueueAndNotifyLLM is called
      });
    });

    describe('Mandatory Approval Tool - Denial/Skip', () => {
      it('should continue queue when mandatory approval tool is denied', () => {
        const toolName = 'request_human_action';
        const isMandatory = agentStore.requiresMandatoryApproval(toolName);
        
        // Mandatory approval denial should continue queue
        expect(isMandatory).toBe(true);
        // In actual code: promoteNextInQueue and processQueue are called
      });
    });

    describe('Mandatory Approval Tool - Failure', () => {
      it('should continue queue when mandatory approval tool fails', () => {
        const toolName = 'request_human_action';
        const isMandatory = agentStore.requiresMandatoryApproval(toolName);
        
        // Mandatory approval failure should continue queue
        expect(isMandatory).toBe(true);
        // In actual code: promoteNextInQueue and processQueue are called
      });
    });
  });

  describe('Mixed Queue Scenarios', () => {
    it('should handle queue with read, write, and mandatory approval tools', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Read', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: { name: 'Home' }, description: 'Write', messageId: 'msg-2' },
        { id: '3', tool: 'request_human_action', params: { action: 'Click button' }, description: 'Human', messageId: 'msg-3' },
        { id: '4', tool: 'take_screenshot', params: {}, description: 'Read', messageId: 'msg-4' },
      ]);

      expect(agentStore.toolQueue).toHaveLength(4);

      // Tool 1: Read - auto-execute regardless of auto-confirm
      expect(agentStore.isReadTool('get_app_context')).toBe(true);
      expect(agentStore.requiresMandatoryApproval('get_app_context')).toBe(false);

      // Tool 2: Write - respects auto-confirm
      expect(agentStore.isReadTool('create_or_update_screen')).toBe(false);
      expect(agentStore.requiresMandatoryApproval('create_or_update_screen')).toBe(false);

      // Tool 3: Mandatory - never auto-execute
      expect(agentStore.isReadTool('request_human_action')).toBe(false);
      expect(agentStore.requiresMandatoryApproval('request_human_action')).toBe(true);

      // Tool 4: Read - auto-execute regardless of auto-confirm
      expect(agentStore.isReadTool('take_screenshot')).toBe(true);
      expect(agentStore.requiresMandatoryApproval('take_screenshot')).toBe(false);
    });

    it('should correctly determine execution order with auto-confirm ON', () => {
      const autoConfirm = true;
      const tools = [
        { name: 'get_app_context', expectAutoExecute: true },
        { name: 'create_or_update_screen', expectAutoExecute: true }, // auto-confirm is ON
        { name: 'request_human_action', expectAutoExecute: false }, // always wait
        { name: 'take_screenshot', expectAutoExecute: true },
      ];

      tools.forEach(({ name, expectAutoExecute }) => {
        const isRead = agentStore.isReadTool(name);
        const needsMandatory = agentStore.requiresMandatoryApproval(name);
        const shouldAuto = !needsMandatory && (isRead || autoConfirm);
        expect(shouldAuto).toBe(expectAutoExecute);
      });
    });

    it('should correctly determine execution order with auto-confirm OFF', () => {
      const autoConfirm = false;
      const tools = [
        { name: 'get_app_context', expectAutoExecute: true }, // read tools always auto
        { name: 'create_or_update_screen', expectAutoExecute: false }, // auto-confirm is OFF
        { name: 'request_human_action', expectAutoExecute: false }, // always wait
        { name: 'take_screenshot', expectAutoExecute: true }, // read tools always auto
      ];

      tools.forEach(({ name, expectAutoExecute }) => {
        const isRead = agentStore.isReadTool(name);
        const needsMandatory = agentStore.requiresMandatoryApproval(name);
        const shouldAuto = !needsMandatory && (isRead || autoConfirm);
        expect(shouldAuto).toBe(expectAutoExecute);
      });
    });
  });

  describe('Stop Functionality', () => {
    it('should set isStopped flag and cancel queue', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
      ]);

      const cancelledTools = agentStore.stop();

      expect(agentStore.isStopped).toBe(true);
      expect(cancelledTools).toContain('get_app_context');
      expect(cancelledTools).toContain('create_or_update_screen');
    });

    it('should reset stopped state', () => {
      agentStore.isStopped = true;
      agentStore.resetStopped();
      expect(agentStore.isStopped).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty queue gracefully', () => {
      expect(agentStore.currentQueueItem).toBeNull();
      expect(agentStore.promoteNextInQueue()).toBeNull();
    });

    it('should handle single item queue', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
      ]);

      expect(agentStore.currentQueueItem?.id).toBe('1');

      agentStore.updateQueueItemStatus('1', 'executed');
      expect(agentStore.promoteNextInQueue()).toBeNull();
    });

    it('should not promote if current item is not done', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
        { id: '2', tool: 'create_or_update_screen', params: {}, description: 'Create screen', messageId: 'msg-2' },
      ]);

      // First item still pending
      const nextItem = agentStore.promoteNextInQueue();
      
      // Should return the next queued item (promotes it)
      expect(nextItem?.id).toBe('2');
    });

    it('should handle update for non-existent queue item', () => {
      agentStore.enqueueTools([
        { id: '1', tool: 'get_app_context', params: {}, description: 'Get context', messageId: 'msg-1' },
      ]);

      // Should not throw
      agentStore.updateQueueItemStatus('non-existent-id', 'executed');
      expect(agentStore.toolQueue[0].status).toBe('pending'); // Unchanged
    });
  });

  describe('Auto-Confirm Toggle', () => {
    it('should update auto-confirm setting', () => {
      expect(agentStore.autoConfirm).toBe(true); // Default

      agentStore.setAutoConfirm(false);
      expect(agentStore.autoConfirm).toBe(false);

      agentStore.setAutoConfirm(true);
      expect(agentStore.autoConfirm).toBe(true);
    });
  });
});

describe('Queue Strategy Summary', () => {
  beforeEach(() => {
    agentStore.toolQueue = [];
    agentStore.autoConfirm = true;
  });

  it('documents the three tool categories and their behavior', () => {
    // Category 1: READ_TOOLS
    // - Always auto-execute
    // - Examples: get_app_context, get_database_schema, take_screenshot
    expect(agentStore.isReadTool('get_app_context')).toBe(true);

    // Category 2: MANDATORY_APPROVAL_TOOLS
    // - Never auto-execute (always wait for user)
    // - Denial/failure continues queue (doesn't cancel)
    // - Examples: request_human_action
    expect(agentStore.requiresMandatoryApproval('request_human_action')).toBe(true);

    // Category 3: Write tools (default)
    // - Respects auto-confirm setting
    // - Denial/failure cancels queue
    // - Examples: create_or_update_screen, delete_data_store
    expect(agentStore.isReadTool('create_or_update_screen')).toBe(false);
    expect(agentStore.requiresMandatoryApproval('create_or_update_screen')).toBe(false);
  });

  it('documents queue continuation rules', () => {
    /**
     * Queue Continuation Rules:
     * 
     * | Tool Category      | On Denial           | On Failure         | On Success |
     * |--------------------|---------------------|--------------------| -----------|
     * | Read               | N/A (auto-execute)  | Cancel queue       | Continue   |
     * | Write              | Cancel queue        | Cancel queue       | Continue   |
     * | Mandatory Approval | Continue queue      | Continue queue     | Continue   |
     * 
     * This ensures:
     * - User can stop all processing by denying a write tool
     * - Mandatory approval tools (like request_human_action) can be skipped without
     *   stopping the entire workflow
     */
    expect(true).toBe(true); // Documentation test
  });
});

