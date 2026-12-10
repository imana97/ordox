import React, { useMemo, useContext, createContext } from 'react';
import { observer } from 'mobx-react-lite';
import { componentStore } from '../../stores/ComponentStore';
import type { CanvasComponent as CanvasComponentType } from '../../stores/ComponentStore';
import { makeAutoObservable, runInAction } from 'mobx';
import * as ts from 'typescript';

// Global context for storing all data stores by name
export const DataStoresContext = createContext<Record<string, any>>({});

// Hook for accessing data stores in child components
export const useDataStores = () => useContext(DataStoresContext);

interface DataProviderComponentProps {
  props: {
    storeName?: string;
  };
  component: CanvasComponentType;
}

// Forward reference to avoid circular dependency - will be set by CanvasComponent
let CanvasComponentRef: any = null;

export const setCanvasComponentRef = (ref: any) => {
  CanvasComponentRef = ref;
};

const DataProviderComponent: React.FC<DataProviderComponentProps> = observer(({ props, component }) => {
  const { storeName } = props;
  
  // Get parent stores from context
  const parentStores = useContext(DataStoresContext);

  // Instantiate the store only once
  const storeInstance = useMemo(() => {
    if (!storeName) {
      // No store selected yet - this is normal when first adding the component
      return null;
    }

    // Check if store already exists in parent context (prevent circular reference)
    if (parentStores[storeName]) {
      return null;
    }

    // Get store definition
    const storeDefinition = componentStore.getDataStoreByName(storeName);
    if (!storeDefinition) {
      return null;
    }

    // Check if store is published
    if (!storeDefinition.publishedCode) {
      return null;
    }

    try {
      // Transpile TypeScript to JavaScript for canvas evaluation
      const result = ts.transpileModule(storeDefinition.publishedCode, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.CommonJS,
          removeComments: false,
        },
      });
      
      const jsCode = result.outputText;
      
      // Create a function that evaluates the transpiled JavaScript code
      // Provide both makeAutoObservable and runInAction for MobX stores
      const evaluator = new Function(
        'makeAutoObservable',
        'runInAction',
        'exports',
        `
          "use strict";
          ${jsCode}
          return ${storeName};
        `
      );
      
      const StoreClass = evaluator(makeAutoObservable, runInAction, {});

      // Instantiate the store
      const instance = new StoreClass();
      return instance;
    } catch (error) {
      console.error(`DataProvider: Failed to instantiate store "${storeName}"`, error);
      return null;
    }
  }, [storeName, parentStores]);

  // Merge parent stores with this store
  const allStores = useMemo(() => {
    if (!storeInstance || !storeName) {
      return parentStores;
    }

    return {
      ...parentStores,
      [storeName]: storeInstance,
    };
  }, [parentStores, storeName, storeInstance]);

  return (
    <DataStoresContext.Provider value={allStores}>
      {component.children?.length > 0 ? (
        component.children.map((child) => {
          // Use the forward reference to CanvasComponent
          if (!CanvasComponentRef) {
            console.error('CanvasComponent reference not set');
            return null;
          }
          return <CanvasComponentRef key={child.id} component={child} />;
        })
      ) : null}
    </DataStoresContext.Provider>
  );
});

export default DataProviderComponent;

