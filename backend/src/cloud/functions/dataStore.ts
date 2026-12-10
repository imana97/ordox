/**
 * AppDataStore Cloud Functions
 * Handles data store publishing with TypeScript validation and type extraction
 */

/// <reference path="../types.d.ts" />

import { TypeScriptService } from '../services/typeScriptService';

/**
 * publishDataStore
 * Validates TypeScript code, extracts typeMap, and publishes the data store
 */
Parse.Cloud.define('publishDataStore', async (request) => {
  const { storeId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!storeId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Store ID is required');
  }

  // Fetch the data store
  const query = new Parse.Query('AppDataStore');
  const store = await query.get(storeId, { useMasterKey: true });
  
  if (!store) {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'Data store not found');
  }

  const draftCode = store.get('draftCode');
  const name = store.get('name');

  if (!draftCode) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'No draft code to publish');
  }

  let typeMap = null;

  try {
    // Validate the MobX store structure
    TypeScriptService.validateMobXStore(draftCode, name);
    
    // Extract type information
    typeMap = TypeScriptService.extractTypeMap(draftCode, name);
  } catch (error: any) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, error.message);
  }

  // Update the data store
  store.set('publishedCode', draftCode);
  store.set('status', 'published');
  if (typeMap) {
    store.set('typeMap', typeMap);
  }

  const saved = await store.save(null, { useMasterKey: true });

  return {
    dataStore: {
      id: saved.id,
      status: saved.get('status'),
      publishedCode: saved.get('publishedCode'),
      typeMap: saved.get('typeMap'),
    }
  };
});

