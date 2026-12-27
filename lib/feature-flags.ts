/**
 * Product feature gates. Flip to re-enable without hunting call sites.
 *
 * marketplace=false locks:
 * - /home/marketplace/* UI (layout)
 * - public /api/marketplace* routes
 * - admin /api/admin/marketplace-jobs* routes
 */
export const FEATURE_FLAGS: {
  /** Marketplace hiring listings — locked while unfinished. */
  marketplace: boolean;
} = {
  marketplace: false,
};

export function isMarketplaceEnabled(): boolean {
  return FEATURE_FLAGS.marketplace;
}
