
const MAX_STOCK = 5;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;

  if (!domain || !token) {
    return res.status(500).json({
      error: "Shopify environment variables are missing."
    });
  }

  const query = `
    query GetProducts {
      products(first: 20) {
        nodes {
          id
          title
          handle
          description
          variants(first: 5) {
            nodes {
              id
              title
              availableForSale
              price {
                amount
                currencyCode
              }
            }
          }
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
        body: JSON.stringify({ query })
      }
    );

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Shopify product request failed.");
      return res.status(502).json({
        error: "Unable to retrieve Shopify products."
      });
    }

    const products = result.data.products.nodes.map(product => {
      const variant = product.variants.nodes[0];

      return {
        id: product.id,
        title: product.title,
        handle: product.handle,
        description: product.description,
        variants: variant ? [{
          id: variant.id,
          title: variant.title,
          availableForSale: variant.availableForSale,
          price: variant.price,
          stockLimit: variant.availableForSale ? MAX_STOCK : 0
        }] : []
      };
    });

    res.setHeader(
      "Cache-Control",
      "s-maxage=30, stale-while-revalidate=60"
    );

    return res.status(200).json({ products });

  } catch (error) {
    console.error("Shopify connection failed.");

    return res.status(500).json({
      error: "Shopify connection failed."
    });
  }
}
