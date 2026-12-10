import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { MdKeyboardDoubleArrowLeft } from 'react-icons/md';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { uiStore } from '../stores/UIStore';
import type { ComponentDefinition } from '../stores/ComponentStore';
import { useDraggable } from '@dnd-kit/core';

interface DraggableComponentProps {
  component: ComponentDefinition;
  canDrag: boolean;
}

const DraggableComponent = ({ component, canDrag }: DraggableComponentProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `palette-${component.id}`,
    data: {
      type: 'new-component',
      componentType: component.type,
    },
    disabled: !canDrag,
  });

  const style = {
    opacity: isDragging ? 0.5 : canDrag ? 1 : 0.5,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
  };

  const getBorderColorClass = () => {
    if (component.category === 'Custom') return 'border-l-4 border-l-success';
    if (component.category === 'Data') return 'border-l-4 border-l-primary';
    return '';
  };

  return (
    <div
      ref={setNodeRef}
      className={`bg-base-100 border border-base-300 rounded p-3 mb-2 transition-all ${
        canDrag 
          ? 'cursor-grab active:cursor-grabbing hover:bg-info/10 hover:border-info hover:translate-x-1' 
          : 'cursor-not-allowed opacity-50'
      } ${getBorderColorClass()}`}
      style={style}
      title={canDrag ? undefined : 'View-only mode'}
      {...attributes}
      {...listeners}
    >
      <div className="text-sm font-medium text-base-content">
        {component.displayName}
      </div>
    </div>
  );
};

const ComponentPalette = observer(() => {
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleResizeStart = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = uiStore.componentPalette.width;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;

      // Calculate new width (drag right to increase width)
      const deltaX = e.clientX - startXRef.current;
      const newWidth = startWidthRef.current + deltaX;

      uiStore.setComponentPaletteWidth(newWidth);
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

  const categories = ['Data', 'Layout', 'Custom', 'Paper Components'] as const;

  const getComponentsByCategory = (category: typeof categories[number]) => {
    // allAvailableComponents already includes only published custom components
    const components = componentStore.allAvailableComponents.filter((c) => c.category === category);
    
    // Filter by search text if provided
    if (uiStore.componentPaletteFilter.trim() === '') {
      return components;
    }
    
    return components.filter((c) =>
      c.displayName.toLowerCase().includes(uiStore.componentPaletteFilter.toLowerCase())
    );
  };

  return (
    <div 
      className="bg-base-100 border-r border-base-300 flex flex-col relative"
      style={{ width: `${uiStore.componentPalette.width}px` }}
    >
      {/* Resize Handle */}
      <div
        className="absolute right-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors z-10"
        onMouseDown={handleResizeStart}
      />
      <div className="p-3 border-b border-base-300 bg-base-200 flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <button
            className="btn btn-xs btn-square btn-ghost hover:bg-base-300"
            onClick={() => uiStore.toggleComponentPalette()}
            title="Hide Component Palette"
          >
            <MdKeyboardDoubleArrowLeft size={16} />
          </button>
          <h2 className="text-base font-semibold text-base-content">Components</h2>
        </div>
        <input
          type="text"
          placeholder="Filter..."
          value={uiStore.componentPaletteFilter}
          onChange={(e) => uiStore.setComponentPaletteFilter(e.target.value)}
          className="input input-sm w-full"
        />
      </div>
      <div className="p-2 overflow-y-auto flex-1">
        {categories.map((category) => {
          const components = getComponentsByCategory(category);
          
          // Only show category if it has components
          if (components.length === 0) return null;

          return (
            <div key={category} className="mb-4">
              <h3 className="text-xs font-semibold text-base-content/70 uppercase tracking-wide mb-2">
                {category}
              </h3>
              {components.map((component) => (
                <DraggableComponent 
                  key={component.id} 
                  component={component} 
                  canDrag={appStore.canEdit}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
});

export default ComponentPalette;
