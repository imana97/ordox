/**
 * User Cloud Hooks
 * Handles user signup, plan assignment, and usage tracking
 */

/// <reference path="../types.d.ts" />

/**
 * beforeSave: _User
 * - Assign default "Free" plan to new users
 * - Prevent duplicate accounts with same email
 * - Trust Google's email verification
 */
Parse.Cloud.beforeSave(Parse.User, async (request) => {
  const user = request.object;
  const original = request.original;
  
  // Trust Google's email verification (token already validated by Parse)
  const authData = user.get('authData');
  if (authData?.google?.id_token) {
    try {
      const payload = JSON.parse(
        Buffer.from(authData.google.id_token.split('.')[1], 'base64').toString()
      );
      if (payload.email_verified === true) {
        user.set('emailVerified', true);
      }
    } catch (e) {
      // Ignore JWT decode errors - let Parse handle verification normally
    }
  }
  
  // Only for new users (signup)
  if (!original) {
    // Check if a user with this email already exists
    const email = user.get('email');
    if (email) {
      const existingUserQuery = new Parse.Query(Parse.User);
      existingUserQuery.equalTo('email', email.toLowerCase());
      const existingUser = await existingUserQuery.first({ useMasterKey: true });
      
      if (existingUser && existingUser.id !== user.id) {
        // User with this email already exists
        throw new Parse.Error(
          Parse.Error.ACCOUNT_ALREADY_LINKED,
          `An account with email ${email} already exists. Please log in with your existing account.`
        );
      }
    }
    
    // Normalize email to lowercase
    if (email) {
      user.set('email', email.toLowerCase());
    }
    
    // Find the "Free" plan
    const planQuery = new Parse.Query('Plan');
    planQuery.equalTo('name', 'Free');
    const freePlan = await planQuery.first({ useMasterKey: true });
    
    if (!freePlan) {
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Free plan not found. Please contact support.');
    }
    
    // Assign the free plan to the user
    user.set('userPlan', freePlan);
  }
});

/**
 * afterSave: _User
 * - Create UserUsage and UserPreference for new users
 * - Update ACLs with the user's ID
 */
Parse.Cloud.afterSave(Parse.User, async (request) => {
  const user = request.object;
  
  // Only for new users (first save)
  if (!request.original) {
    try {
      // Create UserUsage record
      const UserUsage = Parse.Object.extend('UserUsage');
      const userUsage = new UserUsage();
      userUsage.set('storageUsed', 0);
      userUsage.set('textGenerationsUsed', 0);
      userUsage.set('imageGenerationsUsed', 0);
      
      // Set usage reset date to 30 days from now
      const resetDate = new Date();
      resetDate.setDate(resetDate.getDate() + 30);
      userUsage.set('usageResetDate', resetDate);
      
      // Set ACL - only the user can read/write their usage
      const usageACL = new Parse.ACL(user);
      usageACL.setPublicReadAccess(false);
      usageACL.setPublicWriteAccess(false);
      userUsage.setACL(usageACL);
      
      await userUsage.save(null, { useMasterKey: true });
      
      // Create UserPreference record
      const UserPreference = Parse.Object.extend('UserPreference');
      const userPreference = new UserPreference();
      
      // Set ACL - only the user can read/write their preferences
      const prefACL = new Parse.ACL(user);
      prefACL.setPublicReadAccess(false);
      prefACL.setPublicWriteAccess(false);
      userPreference.setACL(prefACL);
      
      await userPreference.save(null, { useMasterKey: true });
      
      // Update user with pointers
      user.set('userUsage', userUsage);
      user.set('userPreference', userPreference);
      await user.save(null, { useMasterKey: true });
      
    } catch (error) {
      console.error('Error creating user records:', error);
    }
  }
});

