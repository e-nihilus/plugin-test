import { useState, useCallback } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../../../shopify.server";

interface Product {
  id: string;
  title: string;
  handle: string;
  image?: {
    url: string;
  };
  metafield?: {
    value: string;
  };
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  // Fetch products with their 3D model metafield
  const query = `
    query {
      products(first: 50) {
        edges {
          node {
            id
            title
            handle
            featuredImage {
              url
            }
            metafield(namespace: "3d_app", key: "model_url") {
              value
            }
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query);
  const data = await response.json();

  const products: Product[] = data.data.products.edges.map(
    (edge: any) => ({
      id: edge.node.id,
      title: edge.node.title,
      handle: edge.node.handle,
      image: edge.node.featuredImage,
      metafield: edge.node.metafield,
    })
  );

  return { products };
};

export default function ProductsPage() {
  const { products } = useLoaderData<{ products: Product[] }>();
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetcher = useFetcher();

  const handleSelectProduct = useCallback((id: string) => {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    );
  }, []);

  const handleGenerateModels = useCallback(async () => {
    if (selectedProducts.length === 0) {
      alert("Please select at least one product");
      return;
    }

    setIsGenerating(true);

    try {
      // Process each selected product
      for (const productId of selectedProducts) {
        const product = products.find((p) => p.id === productId);
        if (!product?.image) {
          console.warn(`Product ${product?.title} has no image`);
          continue;
        }

        // Call the generation API
        fetcher.submit(
          {
            productId,
            imageUrl: product.image.url,
          },
          { method: "post", action: "/api/generate-3d-model" }
        );
      }

      // After all requests are sent
      setTimeout(() => {
        setIsGenerating(false);
        setSelectedProducts([]);
        alert("3D models generation started. Check back soon!");
      }, 2000);
    } catch (error) {
      console.error("Error generating models:", error);
      setIsGenerating(false);
      alert("Error starting generation process");
    }
  }, [selectedProducts, products, fetcher]);

  return (
    <div style={{ padding: "20px" }}>
      <h1>3D Model Generator</h1>
      
      <div style={{ marginBottom: "20px" }}>
        <h2>Select Products</h2>
        <p>
          Choose products to generate 3D models. The models will be created from
          product images and saved to each product's metafield.
        </p>
      </div>

      {products.length > 0 ? (
        <>
          <div
            style={{
              display: "grid",
              gap: "16px",
              marginBottom: "20px",
              maxHeight: "600px",
              overflowY: "auto",
            }}
          >
            {products.map((product) => (
              <div
                key={product.id}
                style={{
                  display: "flex",
                  gap: "12px",
                  padding: "12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  alignItems: "center",
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedProducts.includes(product.id)}
                  onChange={() => handleSelectProduct(product.id)}
                  style={{ width: "18px", height: "18px", cursor: "pointer" }}
                />
                {product.image && (
                  <img
                    src={product.image.url}
                    alt={product.title}
                    style={{
                      width: "50px",
                      height: "50px",
                      objectFit: "cover",
                      borderRadius: "4px",
                    }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: "0 0 4px 0" }}>{product.title}</h4>
                  <p style={{ margin: "0 0 4px 0", color: "#666", fontSize: "12px" }}>
                    {product.handle}
                  </p>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: "3px",
                      fontSize: "12px",
                      backgroundColor: product.metafield ? "#dff0d8" : "#f5f5f5",
                      color: product.metafield ? "#3c763d" : "#666",
                    }}
                  >
                    {product.metafield ? "✓ 3D Model Generated" : "Pending 3D Model"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleGenerateModels}
            disabled={selectedProducts.length === 0 || isGenerating}
            style={{
              padding: "10px 20px",
              backgroundColor:
                selectedProducts.length === 0 || isGenerating ? "#ccc" : "#000",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              cursor:
                selectedProducts.length === 0 || isGenerating
                  ? "not-allowed"
                  : "pointer",
              fontSize: "14px",
              fontWeight: "bold",
            }}
          >
            {isGenerating
              ? "Generating..."
              : `Generate 3D Models (${selectedProducts.length})`}
          </button>
        </>
      ) : (
        <p style={{ color: "#666" }}>No products found</p>
      )}
    </div>
  );
}
