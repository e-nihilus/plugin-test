import { json, type ActionFunction } from "@remix-run/node";
import { authenticate } from "~/shopify.server";

/**
 * POST /api/generate-3d-model
 * 
 * Receives product image and calls 3D AI API to generate GLB model.
 * Then saves the URL to the product's metafield.
 */
export const action: ActionFunction = async ({ request }) => {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const { admin } = await authenticate.admin(request);
    const { productId, imageUrl } = await request.json();

    if (!productId || !imageUrl) {
      return json(
        { error: "Missing productId or imageUrl" },
        { status: 400 }
      );
    }

    // Call your 3D AI API to generate the model
    const glbUrl = await generateModelFromImage(imageUrl);

    // Save the GLB URL to the product's metafield using GraphQL mutation
    const metafieldMutation = `
      mutation SetProductMetafield($input: MetafieldsSetInput!) {
        metafieldsSet(metafields: [$input]) {
          metafields {
            id
            key
            value
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const response = await admin.graphql(metafieldMutation, {
      variables: {
        input: {
          namespace: "3d_app",
          key: "model_url",
          value: glbUrl,
          valueType: "STRING",
          ownerId: productId, // GraphQL ID format
        },
      },
    });

    const data = await response.json();

    if (data.errors) {
      console.error("GraphQL errors:", data.errors);
      return json(
        { error: "Failed to save metafield", details: data.errors },
        { status: 500 }
      );
    }

    return json({
      success: true,
      glbUrl: glbUrl,
      metafield: data.data.metafieldsSet.metafields[0],
    });
  } catch (error) {
    console.error("Error generating 3D model:", error);
    return json(
      { error: "Internal server error", details: String(error) },
      { status: 500 }
    );
  }
};

/**
 * Calls external 3D AI generation API
 * Replace with your actual API endpoint (e.g., Replicate, RunwayML, etc.)
 */
async function generateModelFromImage(imageUrl: string): Promise<string> {
  const API_ENDPOINT = process.env.AI_3D_API_ENDPOINT || "";
  const API_KEY = process.env.AI_3D_API_KEY || "";

  if (!API_ENDPOINT || !API_KEY) {
    throw new Error(
      "AI 3D API credentials not configured in environment variables"
    );
  }

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        image_url: imageUrl,
        output_format: "glb",
      }),
    });

    if (!response.ok) {
      throw new Error(
        `AI API error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();

    // Assume the API returns { model_url: "https://..." }
    // Adjust based on your actual API response format
    if (!data.model_url) {
      throw new Error("API did not return model_url");
    }

    return data.model_url;
  } catch (error) {
    console.error("Error calling 3D generation API:", error);
    throw error;
  }
}
