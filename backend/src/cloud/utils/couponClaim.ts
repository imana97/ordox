/// <reference path="../types.d.ts" />

type CouponDatabase = {
  update(className: string, query: Record<string, unknown>, changes: Record<string, unknown>): Promise<unknown>;
};

let database: CouponDatabase;

export function configureCouponClaims(controller: CouponDatabase): void {
  database = controller;
}

export async function claimCoupon(couponId: string, user: { toPointer(): object }): Promise<void> {
  const now = { __type: 'Date', iso: new Date().toISOString() };
  try {
    // Use the running Parse Server's database controller for a single conditional update.
    await database.update('Coupon', {
      objectId: couponId,
      usedBy: null,
      usedForApp: null,
    }, {
      usedBy: user.toPointer(),
      usedAt: now,
      updatedAt: now,
    });
  } catch (error) {
    if ((error as { code?: number })?.code === Parse.Error.OBJECT_NOT_FOUND) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'This coupon has already been used');
    }
    throw error;
  }
}
