/**
 * StructurePanel.tsx
 * 
 * C-shaped block tree view for component hierarchy.
 * Container blocks are true C-shapes: closed on left, open on right.
 * All right edges align, left side shows nesting depth.
 */

import { observer } from 'mobx-react-lite';
import { useRef, useEffect } from 'react';
import { reaction } from 'mobx';
import { MdClose, MdChevronRight, MdExpandMore, MdContentCopy, MdKeyboardDoubleArrowLeft, MdVisibility } from 'react-icons/md';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { uiStore } from '../stores/UIStore';
import type { CanvasComponent } from '../stores/ComponentStore';
import { showConfirm } from './ConfirmModal';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

/**
 * Get category color class
 */
const getColor = (type: string): string => {
  if (['DataProvider', 'Repeat'].includes(type)) return 'bg-teal-500';
  if (['Card', 'Card.Title', 'Card.Content', 'Card.Cover', 'Card.Actions', 'Dialog', 'Dialog.Title', 'Dialog.Content', 'Dialog.Actions', 'Dialog.ScrollArea', 'Dialog.Icon', 'Modal', 'Surface', 'Drawer', 'Drawer.Section', 'Drawer.CollapsedItem', 'Drawer.Item'].includes(type)) return 'bg-purple-500';
  if (['View', 'ScrollView', 'KeyboardAwareScrollView', 'SafeAreaView'].includes(type)) return 'bg-blue-500';
  if (['TextInput', 'Button', 'IconButton', 'FAB', 'Checkbox', 'RadioButton', 'Switch', 'SegmentedButtons', 'Searchbar', 'ToggleButton'].includes(type)) return 'bg-orange-500';
  if (['List.Section', 'List.Item', 'List.Accordion', 'List.AccordionGroup', 'List.Subheader', 'List.Icon', 'Menu', 'Menu.Item'].includes(type)) return 'bg-green-500';
  if (['Appbar', 'Appbar.Header', 'Appbar.Content', 'Appbar.Action', 'Appbar.BackAction', 'BottomNavigation', 'BottomNavigation.Bar'].includes(type)) return 'bg-pink-500';
  return 'bg-slate-500';
};

interface SortableItemProps {
  component: CanvasComponent;
  depth: number;
}

const SortableItem = observer(({ component, depth }: SortableItemProps) => {
  const isSelected = componentStore.selectedComponentId === component.id;
  const isEditing = uiStore.structureItemEdit.editingComponentId === component.id;
  const isAgentMode = uiStore.editorMode === 'agent';
  const inputRef = useRef<HTMLInputElement>(null);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: component.id,
    disabled: isEditing || !appStore.canEdit || isAgentMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const definition = componentStore.allAvailableComponents.find(c => c.type === component.type);
  const acceptsChildren = definition?.acceptsChildren || false;
  const isCollapsed = component.isCollapsed || false;
  const colorClass = getColor(component.type);

  useEffect(() => {
    const disposer = reaction(
      () => uiStore.structureItemEdit.editingComponentId,
      (editingId) => {
        if (editingId === component.id && inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }
    );
    return () => disposer();
  }, [component.id]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // In agent mode, structure panel is view-only
    if (isAgentMode) return;
    componentStore.selectComponent(component.id);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!appStore.canEdit || isAgentMode) return;
    uiStore.setStructureItemEditing(component.id, component.name);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!appStore.canEdit || isAgentMode) return;
    const confirmed = await showConfirm(`Delete "${component.name}"?`, {
      title: 'Delete Component',
      confirmText: 'Delete',
      isDanger: true,
    });
    if (confirmed) componentStore.removeComponent(component.id);
  };

  const handleNameSubmit = () => {
    if (uiStore.structureItemEdit.editName.trim()) {
      componentStore.updateComponentName(component.id, uiStore.structureItemEdit.editName.trim());
    }
    uiStore.setStructureItemEditing(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleNameSubmit();
    else if (e.key === 'Escape') uiStore.setStructureItemEditing(null);
  };

  const handleCollapse = (e: React.MouseEvent) => {
    e.stopPropagation();
    componentStore.toggleCollapse(component.id);
  };

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!appStore.canEdit || isAgentMode) return;
    componentStore.duplicateComponent(component.id);
  };

  // ===== C-SHAPED CONTAINER =====
  if (acceptsChildren) {
    return (
      <div 
        ref={setNodeRef} 
        style={style} 
        className={`my-1 rounded ${isSelected ? 'ring-2 ring-info ring-offset-1' : ''}`}
      >
        {/* Top bar of C */}
        <div
          {...attributes}
          {...listeners}
          className={`
            group flex items-center gap-1 py-1.5 px-2 rounded-t
            ${colorClass} text-white
            cursor-grab active:cursor-grabbing
          `}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
        >
          <button
            className="btn btn-xs btn-ghost btn-square p-0 min-h-0 h-5 w-5 text-white/80 hover:text-white hover:bg-white/20"
            onClick={handleCollapse}
          >
            {isCollapsed ? <MdChevronRight size={14} /> : <MdExpandMore size={14} />}
          </button>

          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              className="input input-xs flex-1 h-5 min-h-0 text-xs bg-white/90 text-base-content"
              value={uiStore.structureItemEdit.editName}
              onChange={(e) => uiStore.setStructureItemEditName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleNameSubmit}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="flex-1 text-xs truncate">
              <span className="font-bold">{component.type}:</span>{' '}
              <span className="opacity-80">{component.name}</span>
            </span>
          )}

          <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
            {appStore.canEdit && (
              <>
                <button className="btn btn-xs btn-ghost btn-square p-0 min-h-0 h-5 w-5 text-white/80 hover:text-white hover:bg-white/20" onClick={handleDuplicate}>
                  <MdContentCopy size={11} />
                </button>
                <button className="btn btn-xs btn-ghost btn-square p-0 min-h-0 h-5 w-5 text-white/80 hover:text-white hover:bg-white/20" onClick={handleDelete}>
                  <MdClose size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Middle: Left edge + children slot */}
        {!isCollapsed && (
          <>
            <div className="flex">
              <div className={`w-3 ${colorClass} flex-shrink-0`} />
              <ChildrenSlot component={component} depth={depth} />
            </div>
            {/* Drop zone at bottom of C */}
            <BottomDropZone componentId={component.id} colorClass={colorClass} />
          </>
        )}

        {/* Bottom bar of C */}
        <div className={`h-2 ${colorClass} rounded-b`} />
      </div>
    );
  }

  // ===== SIMPLE LEAF BLOCK =====
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`
        group flex items-center gap-1 py-1.5 px-2 my-1 rounded text-white
        cursor-grab active:cursor-grabbing
        ${colorClass}
        ${isSelected ? 'ring-2 ring-info ring-offset-1' : ''}
      `}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          className="input input-xs flex-1 h-5 min-h-0 text-xs bg-white/90 text-base-content"
          value={uiStore.structureItemEdit.editName}
          onChange={(e) => uiStore.setStructureItemEditName(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleNameSubmit}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="flex-1 text-xs truncate">
          <span className="font-bold">{component.type}:</span>{' '}
          <span className="opacity-80">{component.name}</span>
        </span>
      )}
      <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
        {appStore.canEdit && (
          <>
            <button className="btn btn-xs btn-ghost btn-square p-0 min-h-0 h-5 w-5 text-white/80 hover:text-white hover:bg-white/20" onClick={handleDuplicate}>
              <MdContentCopy size={11} />
            </button>
            <button className="btn btn-xs btn-ghost btn-square p-0 min-h-0 h-5 w-5 text-white/80 hover:text-white hover:bg-white/20" onClick={handleDelete}>
              <MdClose size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  );
});

/**
 * ChildrenSlot - The open area inside the C where children go
 */
interface ChildrenSlotProps {
  component: CanvasComponent;
  depth: number;
}

const ChildrenSlot = observer(({ component, depth }: ChildrenSlotProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: `${component.id}-children` });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-1 py-1 pl-2 min-h-6 bg-base-200 rounded transition-colors
        ${isOver ? 'bg-info/20' : ''}
      `}
    >
      {component.children.length > 0 && (
        <SortableContext items={component.children.map(c => c.id)} strategy={verticalListSortingStrategy}>
          {component.children.map((child) => (
            <SortableItem key={child.id} component={child} depth={depth + 1} />
          ))}
        </SortableContext>
      )}
    </div>
  );
});

/**
 * BottomDropZone - Drop zone at the bottom of C-shaped containers
 */
interface BottomDropZoneProps {
  componentId: string;
  colorClass: string;
}

const BottomDropZone = observer(({ componentId, colorClass }: BottomDropZoneProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: `${componentId}-drop-zone` });

  return (
    <div className={`flex`}>
      <div className={`w-3 ${colorClass} flex-shrink-0`} />
      <div
        ref={setNodeRef}
        className={`
          flex-1 py-1.5 text-center text-[10px] rounded transition-colors border-t border-dashed
          ${isOver 
            ? 'bg-info/30 border-info text-info' 
            : 'bg-base-200 border-base-300 text-base-content/40'
          }
        `}
      >
        Drop here
      </div>
    </div>
  );
});

/**
 * RootDropArea
 */
const RootDropArea = () => {
  const { setNodeRef, isOver } = useDroppable({ id: 'root-children' });

  return (
    <div
      ref={setNodeRef}
      className={`
        my-2 py-3 border-2 border-dashed rounded text-center text-xs transition-all
        ${isOver ? 'bg-info/20 border-info text-info' : 'border-base-300 text-base-content/40'}
      `}
    >
      Drop to add to root
    </div>
  );
};

/**
 * StructurePanel
 */
const StructurePanel = observer(() => {
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleResizeStart = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = uiStore.structurePanel.width;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - startXRef.current;
      uiStore.setStructurePanelWidth(startWidthRef.current + deltaX);
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const isAgentMode = uiStore.editorMode === 'agent';

  return (
    <div
      className="bg-base-100 border-r border-base-300 flex flex-col overflow-hidden relative select-none"
      style={{ width: `${uiStore.structurePanel.width}px` }}
    >
      {/* Resize handle - disabled in agent mode */}
      {!isAgentMode && (
        <div
          className="absolute right-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors z-10"
          onMouseDown={handleResizeStart}
        />
      )}

      <div className="p-3 border-b border-base-300 bg-base-200 flex items-center gap-2 flex-shrink-0">
        {/* Hide button - only show in visual mode */}
        {!isAgentMode && (
          <button
            className="btn btn-xs btn-square btn-ghost hover:bg-base-300"
            onClick={() => uiStore.toggleStructure()}
            title="Hide"
          >
            <MdKeyboardDoubleArrowLeft size={16} />
          </button>
        )}
        <h2 className="text-sm font-semibold">Structure</h2>
        {isAgentMode && (
          <span className="badge badge-info badge-sm ml-auto gap-1">
            <MdVisibility size={12} />
            View Only
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {componentStore.canvasComponents.length === 0 ? (
          <RootDropArea />
        ) : (
          <>
            <SortableContext items={componentStore.canvasComponents.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {componentStore.canvasComponents.map((component) => (
                <SortableItem key={component.id} component={component} depth={0} />
              ))}
            </SortableContext>
            <RootDropArea />
          </>
        )}
      </div>
    </div>
  );
});

export default StructurePanel;
