import { json, type ActionFunction } from "@remix-run/node";

/**
 * POST /api/deepar-license
 * 
 * Returns the appropriate DeepAR license key for the requesting store.
 * This allows the frontend to use the correct license for each store domain.
 */
export const action: ActionFunction = async ({ request }) => {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const { shop } = await request.json();

    if (!shop) {
      return json({ error: "Missing shop parameter" }, { status: 400 });
    }

    // Get the appropriate license key for this shop
    // You should have a mapping of shops to their DeepAR license keys
    const licenseKey = await getLicenseKeyForShop(shop);

    if (!licenseKey) {
      return json({ error: "No license found for this shop" }, { status: 404 });
    }

    return json({ licenseKey });
  } catch (error) {
    console.error("Error fetching license:", error);
    return json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
};

/**
 * Get DeepAR license key for a specific shop
 * 
 * Implementation options:
 * 1. Database lookup: Store shop-to-license mapping in database
 * 2. Environment variable: Single license if you're testing
 * 3. DeepAR Account API: Call DeepAR's API to generate per-domain licenses
 */
async function getLicenseKeyForShop(shop: string): Promise<string | null> {
  // Option 1: Simple environment variable (for single shop testing)
  if (process.env.DEEPAR_LICENSE_KEY) {
    return process.env.DEEPAR_LICENSE_KEY;
  }

  // Option 2: Environment variable with shop mapping
  const shopLicenseMap = process.env.DEEPAR_SHOP_LICENSES;
  if (shopLicenseMap) {
    const licenses = JSON.parse(shopLicenseMap);
    return licenses[shop] || null;
  }

  // Option 3: Database lookup
  // Example with Prisma:
  // const license = await db.deeparLicense.findUnique({
  //   where: { shopDomain: shop }
  // });
  // return license?.licenseKey || null;

  return null;
}
