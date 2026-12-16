
const MAX_PER_PRODUCT = 5;

const ALLOWED_VARIANTS = new Set([
  "gid://shopify/ProductVariant/48931856220332",
  "gid://shopify/ProductVariant/48931872243884"
]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;

  if (!domain || !token) {
    return res.status(500).json({
      error: "Shopify configuration missing."
    });
  }

  const inputLines = req.body?.lines;

  if (
    !Array.isArray(inputLines) ||
    inputLines.length === 0 ||
    inputLines.length > 10
  ) {
    return res.status(400).json({
      error: "Invalid cart."
    });
  }

  const quantities = new Map();

  for (const line of inputLines) {
    if (
      !line ||
      !ALLOWED_VARIANTS.has(line.merchandiseId) ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1
    ) {
      return res.status(400).json({
        error: "Invalid cart item."
      });
    }

    const currentQuantity =
      quantities.get(line.merchandiseId) || 0;

    const newQuantity = currentQuantity + line.quantity;

    if (newQuantity > MAX_PER_PRODUCT) {
      return res.status(400).json({
        error: "Maximum 5 units allowed per product."
      });
    }

    quantities.set(line.merchandiseId, newQuantity);
  }

  const lines = Array.from(quantities, ([merchandiseId, quantity]) => ({
    merchandiseId,
    quantity
  }));

  const query = `
    mutation CreateCart($lines: [CartLineInput!]) {
      cartCreate(input: { lines: $lines }) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          message
        }
      }
    }
  `;

  try {
    const response = await fetch(
      `https://${domain}/api/2026-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Shopify-Storefront-Private-Token": token
        },
        body: JSON.stringify({
          query,
          variables: { lines }
        })
      }
    );

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Shopify checkout request failed.");

      return res.status(502).json({
        error: "Shopify checkout unavailable."
      });
    }

    const checkout = result.data?.cartCreate;

    if (
      checkout?.userErrors?.length ||
      !checkout?.cart?.checkoutUrl
    ) {
      return res.status(400).json({
        error:
          checkout?.userErrors?.[0]?.message ||
          "Could not create cart."
      });
    }

    return res.status(200).json({
      checkoutUrl: checkout.cart.checkoutUrl
    });

  } catch (error) {
    console.error("Checkout request failed.");

    return res.status(500).json({
      error: "Checkout request failed."
    });
  }
}
