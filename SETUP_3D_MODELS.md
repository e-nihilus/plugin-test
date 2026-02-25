# 3D Model Plugin Setup Guide

This guide walks you through setting up the Shopify 3D Model plugin with SparkJS and DeepAR integration.

## Overview

The plugin follows this flow:
1. **Admin Selection**: Admin selects products and initiates 3D model generation
2. **API Processing**: Product images are sent to AI API to generate GLB models
3. **Metafield Storage**: Generated model URLs are saved to product metafields
4. **Storefront Display**: Theme extension displays models with SparkJS and offers VTO with DeepAR

## Prerequisites

- Shopify CLI installed globally
- Node.js 16+ 
- A Shopify development store
- DeepAR license (free tier available at https://www.deepar.ai)
- 3D AI API credentials (Replicate, RunwayML, or similar)

## Step 1: Configure Environment Variables

Create a `.env` file in the root project directory:

```
# Shopify
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SCOPES=write_products,read_products,write_themes,read_themes

# 3D Generation AI API
AI_3D_API_ENDPOINT=https://api.replicate.com/v1/predictions
AI_3D_API_KEY=your_replicate_api_token

# DeepAR License
DEEPAR_LICENSE_KEY=your_deepar_license_key

# Optional: If you have multiple stores with different licenses
# DEEPAR_SHOP_LICENSES={"store1.myshopify.com":"license1","store2.myshopify.com":"license2"}
```

### Getting API Credentials

**DeepAR License:**
1. Sign up at https://www.deepar.ai/
2. Create a new license for your domain (e.g., `shop.myshopify.com`)
3. Copy the license key

**3D Generation API (Replicate example):**
1. Sign up at https://replicate.com/
2. Generate an API token
3. Use model `stability-ai/stable-diffusion-3d` or similar

## Step 2: Define Metafields

The plugin uses product metafields to store 3D model URLs. You need to define this in your Shopify store:

### Option A: Via Shopify Admin (Manual)
1. Go to **Settings → Metafields** → **Products**
2. Create a new metafield definition:
   - **Name**: 3D Model URL
   - **Namespace**: `3d_app`
   - **Key**: `model_url`
   - **Type**: Single line text
   - **Description**: URL to the GLB 3D model file

### Option B: Via GraphQL Mutation (Programmatic)
The plugin can create this automatically on first run, or you can use:

```graphql
mutation CreateMetafieldDefinition {
  metafieldDefinitionCreate(input: {
    name: "3D Model URL"
    namespace: "3d_app"
    key: "model_url"
    description: "URL to the GLB 3D model file"
    type: "single_line_text_field"
  }) {
    metafieldDefinition {
      id
      name
    }
    userErrors {
      field
      message
    }
  }
}
```

## Step 3: Deploy Theme Extension

The theme extension is pre-built in `/extensions/3d-viewer/`.

### Files Structure:
```
extensions/
└── 3d-viewer/
    ├── shopify.app.toml          # Extension config
    ├── blocks/
    │   └── 3d-viewer.liquid      # Liquid template with HTML/JS
    └── assets/
        └── spark-integration.js   # JavaScript for SparkJS & DeepAR
```

### Deploy to Theme:
```bash
# From the project root
npm run shopify app dev

# Or manually:
cd extensions/3d-viewer
shopify theme push --store your-store.myshopify.com
```

### Add to Product Template:
1. In Shopify Theme Editor:
   - Go to **Products** page template
   - Click **Add section** → **Apps**
   - Find and add **3D Viewer Extension**

## Step 4: Configure Plugin in Admin

1. Start the development server:
```bash
npm run shopify app dev
```

2. Open the app in your Shopify admin

3. Navigate to **Products** in the app menu

4. Select products you want to generate 3D models for

5. Click **Generate 3D Models**

6. The plugin will:
   - Fetch product images
   - Call your 3D AI API
   - Save model URLs to product metafields

## Step 5: Verify Storefront Display

1. Go to a product page where a model was generated
2. You should see the 3D model displayed in the gallery (SparkJS)
3. Click **Probar en Realidad Aumentada (VTO)** to test DeepAR
4. Allow camera access when prompted
5. The AR try-on should initialize

## Troubleshooting

### Model not displaying
- Check that the metafield value contains a valid URL
- Verify CORS headers are set correctly on your model file server
- Check browser console for errors

### DeepAR not initializing
- Verify license key is correct for the domain
- Check that camera permissions are granted
- Ensure Deep AR library is loaded (check network tab)

### Generation failed
- Verify AI API credentials in `.env`
- Check that product has an image
- Review API response format matches expected schema

## API Response Format

Your 3D AI API should return responses in this format:

```json
{
  "model_url": "https://your-cdn.com/models/product-id.glb"
}
```

Adjust `/app/routes/api/generate-3d-model.tsx` if your API returns a different format.

## CORS Configuration

If hosting 3D models on your own server, ensure CORS headers are set:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

## Production Deployment

For production:

1. **DeepAR Licensing**: Get a proper commercial license
2. **HTTPS Only**: All URLs must be HTTPS
3. **CDN**: Host GLB files on a CDN (Cloudflare, AWS CloudFront, etc.)
4. **Environment**: Use production Shopify store and environment variables
5. **Error Monitoring**: Set up error tracking (Sentry, LogRocket, etc.)

## Testing

### Manual Testing
- Test with different product images
- Test on different devices (mobile, tablet, desktop)
- Test camera permissions and AR functionality
- Test with different model formats (if supporting multiple formats)

### Unit Tests
Add tests for:
- Model generation API integration
- Metafield mutations
- DeepAR initialization
- SparkJS rendering

## Support & Documentation

- [Shopify Theme Extensions Docs](https://shopify.dev/docs/themes/app-extensions)
- [SparkJS Documentation](https://docs.sparkjs.dev)
- [DeepAR Web SDK Docs](https://www.deepar.ai/docs/web)
- [Shopify Liquid Reference](https://shopify.dev/docs/api/liquid)
- [Shopify Metafields API](https://shopify.dev/docs/api/metafield-api)
