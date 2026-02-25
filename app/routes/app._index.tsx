import { useState, useEffect, useCallback } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

interface Product {
  id: string;
  title: string;
  handle: string;
  status: string;
  imageUrl?: string;
  model3dUrl?: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  const response = await admin.graphql(
    `#graphql
    query GetProducts {
      products(first: 50) {
        edges {
          node {
            id
            title
            handle
            status
            featuredImage {
              url
              altText
            }
            metafield(namespace: "3d_app", key: "model_url") {
              value
            }
          }
        }
      }
    }`,
  );

  const data = await response.json();

  const products: Product[] = data.data!.products.edges.map((edge: any) => ({
    id: edge.node.id,
    title: edge.node.title,
    handle: edge.node.handle,
    status: edge.node.status,
    imageUrl: edge.node.featuredImage?.url || undefined,
    model3dUrl: edge.node.metafield?.value || undefined,
  }));

  return { products };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const productIds = JSON.parse(formData.get("productIds") as string);

  const results: { productId: string; success: boolean; error?: string }[] = [];

  for (const productId of productIds) {
    try {
      // Get product image from Shopify
      const productResponse = await admin.graphql(
        `#graphql
        query GetProductImage($id: ID!) {
          product(id: $id) {
            featuredImage {
              url
            }
          }
        }`,
        { variables: { id: productId } },
      );

      const productData = await productResponse.json();
      const imageUrl = productData.data?.product?.featuredImage?.url;

      if (!imageUrl) {
        results.push({
          productId,
          success: false,
          error: "No image found",
        });
        continue;
      }

      // Call Replicate 3D generation API
      const apiEndpoint = process.env.AI_3D_API_ENDPOINT;
      const apiKey = process.env.AI_3D_API_KEY;
      const modelVersion = process.env.AI_3D_MODEL_VERSION;

      if (!apiEndpoint || !apiKey || !modelVersion) {
        results.push({
          productId,
          success: false,
          error: "3D API not configured (need ENDPOINT, KEY, and MODEL_VERSION)",
        });
        continue;
      }

      const createResponse = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${apiKey}`,
          Prefer: "wait",
        },
        body: JSON.stringify({
          version: modelVersion,
          input: {
            image: imageUrl,
            output_format: "glb",
          },
        }),
      });

      if (!createResponse.ok) {
        const errorBody = await createResponse.text();
        results.push({
          productId,
          success: false,
          error: `Replicate error ${createResponse.status}: ${errorBody}`,
        });
        continue;
      }

      const prediction = await createResponse.json();
      let glbUrl: string | null = null;

      if (prediction.status === "succeeded") {
        glbUrl = Array.isArray(prediction.output)
          ? prediction.output[0]
          : prediction.output;
      } else if (prediction.status === "processing" || prediction.status === "starting") {
        const pollUrl = prediction.urls?.get || `${apiEndpoint}/${prediction.id}`;
        for (let i = 0; i < 60; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          const pollRes = await fetch(pollUrl, {
            headers: { Authorization: `Token ${apiKey}` },
          });
          const pollData = await pollRes.json();
          if (pollData.status === "succeeded") {
            glbUrl = Array.isArray(pollData.output)
              ? pollData.output[0]
              : pollData.output;
            break;
          }
          if (pollData.status === "failed" || pollData.status === "canceled") {
            results.push({
              productId,
              success: false,
              error: `Replicate prediction failed: ${pollData.error || "unknown"}`,
            });
            break;
          }
        }
        if (!glbUrl) continue;
      } else {
        results.push({
          productId,
          success: false,
          error: `Unexpected status: ${prediction.status} - ${prediction.error || ""}`,
        });
        continue;
      }

      if (!glbUrl) {
        results.push({
          productId,
          success: false,
          error: "No model URL returned from Replicate",
        });
        continue;
      }

      // Save GLB URL to product metafield in Shopify
      await admin.graphql(
        `#graphql
        mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              key
              value
            }
            userErrors {
              field
              message
            }
          }
        }`,
        {
          variables: {
            metafields: [
              {
                namespace: "3d_app",
                key: "model_url",
                type: "single_line_text_field",
                value: glbUrl,
                ownerId: productId,
              },
            ],
          },
        },
      );

      results.push({ productId, success: true });
    } catch (error) {
      results.push({
        productId,
        success: false,
        error: String(error),
      });
    }
  }

  return { results };
};

export default function Index() {
  const { products } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "with3d" | "without3d">("all");

  const isLoading =
    ["loading", "submitting"].includes(fetcher.state) &&
    fetcher.formMethod === "POST";

  useEffect(() => {
    if (fetcher.data?.results) {
      const successCount = fetcher.data.results.filter(
        (r: any) => r.success,
      ).length;
      const failCount = fetcher.data.results.filter(
        (r: any) => !r.success,
      ).length;

      const failedResults = fetcher.data.results.filter(
        (r: any) => !r.success,
      );

      if (successCount > 0) {
        shopify.toast.show(
          `${successCount} model(s) generated successfully${failCount > 0 ? `, ${failCount} failed` : ""}`,
        );
      } else if (failCount > 0) {
        const errorMsg = failedResults[0]?.error || "Unknown error";
        shopify.toast.show(`Failed: ${errorMsg}`);
      }

      setSelectedIds(new Set());
    }
  }, [fetcher.data, shopify]);

  const filteredProducts = products.filter((p) => {
    if (filter === "with3d") return !!p.model3dUrl;
    if (filter === "without3d") return !p.model3dUrl;
    return true;
  });

  const toggleProduct = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  }, [selectedIds.size, filteredProducts]);

  const handleGenerate = useCallback(() => {
    if (selectedIds.size === 0) return;
    fetcher.submit(
      { productIds: JSON.stringify(Array.from(selectedIds)) },
      { method: "POST" },
    );
  }, [selectedIds, fetcher]);

  const productsWithModel = products.filter((p) => p.model3dUrl).length;
  const productsWithoutModel = products.filter((p) => !p.model3dUrl).length;

  return (
    <s-page heading="3D Model Manager">
      {selectedIds.size > 0 && (
        <s-button
          slot="primary-action"
          onClick={handleGenerate}
          {...(isLoading ? { loading: true } : {})}
        >
          {isLoading
            ? "Generating..."
            : `Generate 3D (${selectedIds.size})`}
        </s-button>
      )}

      {/* Stats section */}
      <s-section>
        <s-stack direction="inline" gap="loose">
          <s-box
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-stack direction="block" gap="tight">
              <s-text variant="headingMd">
                {products.length}
              </s-text>
              <s-text>Total Products</s-text>
            </s-stack>
          </s-box>
          <s-box
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-stack direction="block" gap="tight">
              <s-text variant="headingMd">
                {productsWithModel}
              </s-text>
              <s-text>With 3D Model</s-text>
            </s-stack>
          </s-box>
          <s-box
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-stack direction="block" gap="tight">
              <s-text variant="headingMd">
                {productsWithoutModel}
              </s-text>
              <s-text>Pending</s-text>
            </s-stack>
          </s-box>
        </s-stack>
      </s-section>

      {/* Filters */}
      <s-section>
        <s-stack direction="inline" gap="base">
          <s-button
            variant={filter === "all" ? "primary" : "tertiary"}
            onClick={() => setFilter("all")}
          >
            All ({products.length})
          </s-button>
          <s-button
            variant={filter === "with3d" ? "primary" : "tertiary"}
            onClick={() => setFilter("with3d")}
          >
            ✓ With 3D Model ({productsWithModel})
          </s-button>
          <s-button
            variant={filter === "without3d" ? "primary" : "tertiary"}
            onClick={() => setFilter("without3d")}
          >
            Pending ({productsWithoutModel})
          </s-button>
        </s-stack>
      </s-section>

      {/* Product list */}
      <s-section heading="Products">
        {filteredProducts.length > 0 ? (
          <>
            {/* Select all bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "8px 12px",
                borderBottom: "1px solid #e1e3e5",
                marginBottom: "4px",
              }}
            >
              <s-button
                variant="tertiary"
                onClick={() =>
                  setSelectedIds(new Set(filteredProducts.map((p) => p.id)))
                }
              >
                Select all
              </s-button>
              <s-button
                variant="tertiary"
                onClick={() => setSelectedIds(new Set())}
                {...(selectedIds.size === 0 ? { disabled: true } : {})}
              >
                Deselect all
              </s-button>
              {selectedIds.size > 0 && (
                <s-text>{selectedIds.size} selected</s-text>
              )}
            </div>

            {/* Product rows */}
            <div
              style={{
                maxHeight: "600px",
                overflowY: "auto",
              }}
            >
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => toggleProduct(product.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px",
                    borderBottom: "1px solid #f1f1f1",
                    cursor: "pointer",
                    backgroundColor: selectedIds.has(product.id)
                      ? "#f0f5ff"
                      : "transparent",
                    transition: "background-color 0.15s",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(product.id)}
                    onChange={() => toggleProduct(product.id)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: "18px",
                      height: "18px",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  />

                  {/* Product image */}
                  <div
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "8px",
                      overflow: "hidden",
                      backgroundColor: "#f6f6f7",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: "24px" }}>📦</span>
                    )}
                  </div>

                  {/* Product info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "14px",
                        marginBottom: "4px",
                      }}
                    >
                      {product.title}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#6d7175",
                      }}
                    >
                      {product.handle}
                    </div>
                  </div>

                  {/* 3D status badge */}
                  <div
                    style={{
                      padding: "4px 12px",
                      borderRadius: "12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      flexShrink: 0,
                      backgroundColor: product.model3dUrl
                        ? "#aee9d1"
                        : "#ffd79d",
                      color: product.model3dUrl ? "#0d542b" : "#6a3500",
                    }}
                  >
                    {product.model3dUrl ? "✓ 3D Ready" : "⏳ Pending"}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <s-box padding="loose">
            <s-stack direction="block" gap="base">
              <s-text>No products found with the current filter.</s-text>
            </s-stack>
          </s-box>
        )}
      </s-section>

      {/* Sidebar info */}
      <s-section slot="aside" heading="How it works">
        <s-unordered-list>
          <s-list-item>
            Select the products you want to convert to 3D
          </s-list-item>
          <s-list-item>
            Click "Generate 3D" to start the conversion
          </s-list-item>
          <s-list-item>
            The 3D model URL is saved in each product's metafield
            (3d_app.model_url)
          </s-list-item>
          <s-list-item>
            Products with 3D models will display a 3D viewer in
            your storefront via the Theme Extension
          </s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section slot="aside" heading="Status">
        <s-paragraph>
          <s-text variant="headingSm">
            {productsWithModel} / {products.length}
          </s-text>{" "}
          products have 3D models
        </s-paragraph>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
