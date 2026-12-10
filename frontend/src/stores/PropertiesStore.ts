import { makeAutoObservable } from 'mobx';
import { componentStore, ROOT_VIEW_ID } from './ComponentStore';
import { uiStore } from './UIStore';

class PropertiesStore {
  // Local copy of the style being edited
  editingStyle: Record<string, unknown> = {};
  // Track if we're editing to prevent external updates
  isEditing: boolean = false;

  constructor() {
    makeAutoObservable(this);
  }

  // Get the current style being edited based on selected component and breakpoint
  getCurrentStyle(): Record<string, unknown> {
    if (!this.isEditing) {
      // Sync from source if not actively editing
      const selectedId = componentStore.selectedComponentId;
      const selectedBreakpoint = uiStore.selectedBreakpoint;
      
      if (selectedId === ROOT_VIEW_ID) {
        this.editingStyle = componentStore.getRootViewStyle();
      } else if (selectedId) {
        const component = componentStore.findComponentById(selectedId);
        
        // For View and ScrollView, get responsive styles if available
        if ((component?.type === 'View' || component?.type === 'ScrollView') && component?.responsive) {
          this.editingStyle = component.responsive[selectedBreakpoint]?.style || {};
        } else {
          // For other components or no responsive config, use regular style
          this.editingStyle = component?.props?.style || {};
        }
      } else {
        this.editingStyle = {};
      }
    }
    
    return this.editingStyle;
  }

  // Update the style being edited
  updateEditingStyle(style: Record<string, unknown>) {
    this.editingStyle = style;
    this.isEditing = true;
  }

  // Apply the edited style to the component/root view or responsive config
  applyStyle() {
    const selectedId = componentStore.selectedComponentId;
    const selectedBreakpoint = uiStore.selectedBreakpoint;
    
    if (selectedId === ROOT_VIEW_ID) {
      componentStore.updateRootViewStyle(this.editingStyle);
    } else if (selectedId) {
      const component = componentStore.findComponentById(selectedId);
      
      // For View and ScrollView, save to responsive config
      if (component?.type === 'View' || component?.type === 'ScrollView') {
        componentStore.updateComponentResponsive(selectedId, selectedBreakpoint, {
          style: this.editingStyle as Record<string, any>,
        });
      } else {
        // For other components, use regular props.style
        componentStore.updateComponentProps(selectedId, { 
          style: this.editingStyle 
        });
      }
    }
    
    this.isEditing = false;
  }

  // Reset editing state (called when switching components)
  resetEditing() {
    this.isEditing = false;
    this.editingStyle = {};
  }

  // Get the component type for context
  getComponentType(): string | undefined {
    const selectedId = componentStore.selectedComponentId;
    
    if (selectedId === ROOT_VIEW_ID) {
      return 'View';
    } else if (selectedId) {
      const component = componentStore.findComponentById(selectedId);
      return component?.type;
    }
    
    return undefined;
  }

  // Get the parent type for context
  getParentType(): string | undefined {
    const selectedId = componentStore.selectedComponentId;
    
    if (selectedId === ROOT_VIEW_ID || !selectedId) {
      return undefined;
    }
    
    const component = componentStore.findComponentById(selectedId);
    if (component?.parentId) {
      const parent = componentStore.findComponentById(component.parentId);
      return parent?.type;
    }
    
    return undefined;
  }
}

export const propertiesStore = new PropertiesStore();

