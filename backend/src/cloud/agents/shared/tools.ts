/**
 * Shared tool definitions and utilities for Ordo agents
 */

// Tool definition interface used by all agents
export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: Record<string, any>;
}

/**
 * Helper function to generate human-readable action descriptions
 */
export function getActionDescription(toolName: string, input: Record<string, any>): string {
  switch (toolName) {
    // Compound tools
    case 'create_or_update_data_store':
      return `Create/update data store "${input.name}"`;
    case 'create_or_update_screen':
      return `Create/update screen "${input.name}" (${input.componentTree?.length || 0} components)`;
    case 'delete_screen':
      return `Delete screen "${input.name}"`;
    case 'delete_data_store':
      return `Delete data store "${input.name}"`;
    // Read tools
    case 'get_app_context':
      return `Get app context`;
    case 'get_app_logs':
      return `Get last ${input.limit || 20} app logs`;
    case 'clear_app_logs':
      return `Clear app logs`;
    case 'get_component_reference':
      return `Get reference for: ${(input.components || []).join(', ')}`;
    case 'get_expo_plugin_reference':
      return `Get Expo plugin reference for: ${(input.plugins || []).join(', ')}`;
    case 'get_screen_code':
      return `Get code for screen "${input.name}"`;
    case 'get_datastore_code':
      return `Get code for data store "${input.name}"`;
    case 'get_custom_component_code':
      return `Get code for custom component "${input.name}"`;
    // Custom component tools
    case 'create_or_update_custom_component':
      return `Create/update custom component "${input.name}"`;
    case 'delete_custom_component':
      return `Delete custom component "${input.name}"`;
    // Theme tools
    case 'create_theme':
      return `Create custom theme "${input.name}"`;
    case 'update_theme':
      return `Update theme`;
    case 'delete_theme':
      return `Delete theme`;
    case 'set_theme':
      return `Apply theme`;
    case 'set_theme_mode':
      return `Switch to ${input.mode} mode`;
    // Package tools
    case 'install_package':
      return `Install package "${input.name}"`;
    case 'remove_package':
      return `Remove package "${input.name}"`;
    // Snapshot tools
    case 'create_snapshot':
      return `Create snapshot: "${input.message}"`;
    case 'revert_to_snapshot':
      return `Revert to snapshot`;
    // UI interaction tools
    case 'select_screen':
      return `Select screen "${input.screenName}"`;
    case 'refresh_iframe':
      return `Refresh preview`;
    case 'wait':
      return `Wait ${input.seconds} seconds`;
    case 'take_screenshot':
      return `Take screenshot`;
    // DISABLED: reset_context tool
    // case 'reset_context':
    //   return `Reset context${input.reason ? `: ${input.reason}` : ''}`;
    case 'add_to_wishlist':
      return `Adding ${input.category} wish: ${input.description?.substring(0, 50)}...`;
    // Debugging tools
    case 'get_dokku_logs':
      return `Get last ${input.lines || 100} Dokku logs`;
    case 'build_check':
      return `Run build check`;
    case 'lint_code':
      return input.path ? `Lint code at "${input.path}"` : `Lint entire codebase`;
    case 'get_device_info':
      return `Get device info`;
    // Database inspection tools
    case 'get_database_schema':
      return `Get database schema`;
    case 'query_database':
      return `Query ${input.className} (limit: ${input.limit || 10})`;
    // Human-in-the-loop
    case 'request_human_action':
      return `Request human action: ${input.action?.substring(0, 50)}${input.action?.length > 50 ? '...' : ''}`;
    // Asset tools
    case 'search_icons':
      if (input.query && input.category) {
        return `Search icons: "${input.query}" in ${input.category}`;
      } else if (input.query) {
        return `Search icons: "${input.query}"`;
      } else if (input.category) {
        return `Browse icons: ${input.category}`;
      }
      return `List icon categories`;
    case 'generate_image':
      return `Generate image: "${input.prompt?.substring(0, 40)}${input.prompt?.length > 40 ? '...' : ''}" (${input.width || 256}x${input.height || 256})`;
    // Theme tools (compound)
    case 'create_or_update_theme':
      return `Create/update theme "${input.name}"`;
    default:
      return toolName;
  }
}

