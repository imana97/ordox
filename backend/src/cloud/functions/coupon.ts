/**
 * Coupon Cloud Functions
 * Handles coupon request submissions
 */

/// <reference path="../types.d.ts" />

/**
 * Submit a coupon request
 * - Saves the request for admin review
 * - User must have verified email
 */
Parse.Cloud.define('submitCouponRequest', async (request) => {
  const { intendedUse, occupation } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in to request access');
  }

  // Check email verification
  const fullUser = await new Parse.Query(Parse.User).get(user.id, { useMasterKey: true });
  if (!fullUser.get('emailVerified')) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Email must be verified to request access');
  }

  if (!intendedUse || !occupation) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Please fill in all required fields');
  }

  // Check if user already has a pending request
  const existingQuery = new Parse.Query('CouponRequest');
  existingQuery.equalTo('user', user);
  existingQuery.equalTo('status', 'pending');
  const existingRequest = await existingQuery.first({ useMasterKey: true });

  if (existingRequest) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'You already have a pending access request');
  }

  // Create the request
  const CouponRequest = Parse.Object.extend('CouponRequest');
  const couponRequest = new CouponRequest();
  couponRequest.set('user', user);
  couponRequest.set('email', fullUser.get('email'));
  couponRequest.set('intendedUse', intendedUse);
  couponRequest.set('occupation', occupation);
  couponRequest.set('status', 'pending');

  // Set ACL - only the user and admins (via master key) can see
  const acl = new Parse.ACL(user);
  acl.setPublicReadAccess(false);
  acl.setPublicWriteAccess(false);
  couponRequest.setACL(acl);

  await couponRequest.save(null, { useMasterKey: true });

  return { 
    success: true, 
    message: 'Access request submitted! We will review your request and contact you via email.' 
  };
});
