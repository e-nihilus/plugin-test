# 3D Shopify Plugin - Complete Implementation Guide

This guide provides step-by-step instructions to get your Shopify 3D Model Plugin up and running.

## Table of Contents
1. [Quick Start](#quick-start)
2. [Setup & Configuration](#setup--configuration)
3. [Development](#development)
4. [Testing](#testing)
5. [Deployment](#deployment)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start

### 1. Prerequisites
Ensure you have installed:
- **Node.js** 20+ ([download](https://nodejs.org/))
- **npm** 10+ (comes with Node.js)
- **Shopify CLI** globally: `npm install -g @shopify/cli`

### 2. Project Setup
```bash
# Navigate to project directory
cd competitive-shareholder-app

# Install dependencies
npm install
```

### 3. Environment Configuration
```bash
# Copy template and configure
cp .env.example .env

# Edit .env with your credentials:
# - SHOPIFY_API_KEY
# - SHOPIFY_API_SECRET
# - AI_3D_API_KEY & ENDPOINT
# - DEEPAR_LICENSE_KEY
```

### 4. Start Development Server
```bash
npm run shopify app dev
```

The app will open in your Shopify admin dashboard.

---

## Setup & Configuration

### API Credentials Setup

#### Shopify Admin API

1. Go to [Shopify Partner Dashboard](https://partners.shopify.com/)
2. Navigate to **Apps** → **Create an app**
3. Choose **React Router** template
4. In **Configuration**:
   - Copy **API Key** and **API Secret**
   - Set **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://yourapp.example.com/auth/callback` (production)

5. In **Admin API Scopes**, enable:
   - `write_products`
   - `read_products`
   - `write_themes`
   - `read_themes`

#### 3D Model Generation API

**Option 1: Replicate**
1. Sign up at [replicate.com](https://replicate.com/)
2. Create API token in **Account Settings**
3. Set in `.env`:
   ```
   AI_3D_API_ENDPOINT=https://api.replicate.com/v1/predictions
   AI_3D_API_KEY=r8_xxxxxx...
   ```

**Option 2: RunwayML**
1. Sign up at [runwayml.com](https://runwayml.com/)
2. Generate API token
3. Adjust endpoint in `.env` and update API call format in `/app/routes/api/generate-3d-model.tsx`

**Option 3: Custom API**
- Implement your own 3D generation service
- Ensure response format matches:
  ```json
  {
    "model_url": "https://cdn.example.com/models/product-xyz.glb"
  }
  ```

#### DeepAR License

1. Sign up at [deepar.ai](https://www.deepar.ai/)
2. Create a new license for your domain:
   - For local: `localhost`
   - For production: `yourstore.myshopify.com`
3. Copy license key to `.env`:
   ```
   DEEPAR_LICENSE_KEY=your_license_key
   ```

### Metafield Configuration

The plugin stores 3D model URLs in product metafields. Configure this in two ways:

#### Method A: Manual Configuration (Recommended for First-Time)
1. Go to **Settings** → **Metafields**
2. Click **Products**
3. Click **Add Definition**
4. Fill in:
   - **Name**: 3D Model URL
   - **Namespace**: `3d_app`
   - **Key**: `model_url`
   - **Type**: Single line text
5. Click **Save**

#### Method B: GraphQL API (Programmatic)
Execute this GraphQL mutation in GraphQL Explorer:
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

---

## Development

### Project Structure

```
app/
├── routes/
│   ├── app/
│   │   └── products/
│   │       └── index.tsx           # Admin UI for product selection
│   ├── api/
│   │   ├── generate-3d-model.tsx   # 3D generation endpoint
│   │   └── deepar-license.tsx      # License serving endpoint
│   ├── root.tsx                    # App root layout
│   └── shopify.server.ts           # Auth & Admin API client
extensions/
├── 3d-viewer/
│   ├── shopify.app.toml            # Extension config
│   ├── blocks/
│   │   ├── 3d-viewer.liquid        # Storefront template
│   │   └── 3d-viewer.json          # Block schema & settings
│   └── assets/
│       └── spark-integration.js    # SparkJS + DeepAR logic
```

### Key Files

#### `/app/routes/app/products/index.tsx`
Admin UI for selecting products to generate 3D models.

**Features:**
- Product list with images
- Multi-select checkboxes
- Batch generation
- Status badges (Generated/Pending)

**Customization:**
- Change grid layout
- Add filtering/sorting
- Modify styling

#### `/app/routes/api/generate-3d-model.tsx`
Backend API that:
1. Receives product image URL
2. Calls 3D generation AI API
3. Saves GLB URL to product metafield

**To customize:**
1. Update `generateModelFromImage()` function for your API
2. Change metafield namespace/key if needed
3. Add error handling/retry logic

#### `/extensions/3d-viewer/blocks/3d-viewer.liquid`
Storefront template injected into product pages.

**Features:**
- Reads model URL from metafield
- Renders 3D model container
- AR button for VTO
- Modal for camera

**Customization:**
- Change container height
- Update button text
- Modify styling

#### `/extensions/3d-viewer/assets/spark-integration.js`
Client-side JavaScript orchestrating SparkJS and DeepAR.

**SparkJS Part:**
- Loads GLB model using Three.js
- Renders with proper lighting
- Auto-rotation effect
- Responsive sizing

**DeepAR Part:**
- Initializes AR session
- Handles camera permissions
- Loads VTO effects
- Cleanup on close

**To customize:**
- Change rotation speed: `gltf.scene.rotation.y += 0.005;` → adjust decimal
- Update lighting values
- Change effect file URL
- Modify camera config

### Running in Development

```bash
# Start dev server
npm run shopify app dev

# Watch for TypeScript errors
npm run typecheck

# Format code
npm run lint
```

The development server uses ngrok to create a public URL. Your Shopify store can access it at:
`https://your-ngrok-url/`

### Testing Locally

1. **Create test products**
   - Add products with clear images
   - Test with different image resolutions

2. **Test generation**
   - Select products in app
   - Click "Generate 3D Models"
   - Monitor API response
   - Check metafield values

3. **Test storefront**
   - Add "3D Viewer" block to product template
   - Verify model loads
   - Test AR functionality on mobile

---

## Testing

### Unit Testing

Add tests for API routes:

```typescript
// app/routes/api/generate-3d-model.test.ts
import { json } from "@remix-run/node";
import { action } from "./generate-3d-model";

describe("generate-3d-model", () => {
  it("should save metafield on success", async () => {
    // Test implementation
  });

  it("should handle missing image", async () => {
    // Test implementation
  });
});
```

### Integration Testing

Test the full flow:
1. Create product with image
2. Call generation API
3. Verify metafield created
4. Check storefront display

### E2E Testing (Recommended)

Use Cypress or Playwright:

```bash
npm install -D cypress
npx cypress open
```

Create test:
```typescript
// cypress/e2e/3d-model.cy.ts
describe("3D Model Generation", () => {
  it("should generate and display 3D model", () => {
    cy.visit("/products");
    cy.get("[data-product-checkbox]").first().click();
    cy.get("[data-generate-btn]").click();
    cy.contains("success");
  });
});
```

---

## Deployment

### Production Checklist

- [ ] Update `.env` with production credentials
- [ ] Set `NODE_ENV=production`
- [ ] Get commercial DeepAR license
- [ ] Configure CORS on CDN
- [ ] Set up error monitoring
- [ ] Test all functionality
- [ ] Backup database
- [ ] Document API endpoints
- [ ] Configure rate limiting
- [ ] Set up logging

### Deploy to Shopify

```bash
# Build production bundle
npm run build

# Deploy the app
npm run shopify app deploy

# Deploy theme extension (if updated)
cd extensions/3d-viewer
shopify theme push --store production-store.myshopify.com
```

### Deploy to Hosting Platform

**Using Vercel (Recommended)**
```bash
npm install -g vercel
vercel deploy
```

**Using Railway**
```bash
npm install -g @railway/cli
railway link
railway deploy
```

**Using Heroku**
```bash
npm install -g heroku
heroku create your-app-name
git push heroku main
```

### Environment Variables

Set these on your hosting platform:
```
SHOPIFY_API_KEY=prod_key
SHOPIFY_API_SECRET=prod_secret
AI_3D_API_KEY=prod_key
DEEPAR_LICENSE_KEY=prod_license
DATABASE_URL=your_production_db
NODE_ENV=production
SESSION_SECRET=random_string
```

---

## Troubleshooting

### Common Issues

#### 1. "Model not displaying on storefront"
**Symptoms:** Blank 3D container, no error in console

**Solutions:**
- Check metafield contains valid URL
- Verify CORS headers on CDN
- Check console for JavaScript errors
- Test URL directly in browser

#### 2. "DeepAR not initializing"
**Symptoms:** Camera button works but AR doesn't start

**Solutions:**
- Verify license key is correct
- Check domain matches license
- Clear browser cache
- Test on different device/browser
- Check network tab for blocked requests

#### 3. "Generation fails silently"
**Symptoms:** No error message, model not created

**Solutions:**
- Check API credentials in `.env`
- Verify product has image
- Check API response format
- Enable verbose logging
- Test API directly with curl

#### 4. "CORS errors in browser console"
**Symptoms:** "Access to XMLHttpRequest blocked by CORS policy"

**Solutions:**
```
# Add to server headers:
Access-Control-Allow-Origin: https://your-store.myshopify.com
Access-Control-Allow-Methods: GET, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

#### 5. "Products page shows no products"
**Symptoms:** Empty product list

**Solutions:**
- Verify API scopes include `read_products`
- Check admin authentication
- Verify store has products
- Check GraphQL query in console

### Debugging

**Enable verbose logging:**
```typescript
// In routes/api/generate-3d-model.tsx
console.log("Starting generation for:", { productId, imageUrl });
console.log("API response:", data);
```

**Check environment variables:**
```bash
npm run shopify app env
```

**View app logs:**
```bash
# Shopify CLI logs
shopify app dev --verbose

# Check ngrok logs
# View in https://dashboard.ngrok.com/
```

**Test GraphQL queries:**
Use Shopify's GraphQL Explorer at `/admin/api/graphql.json`

### Getting Support

- 📚 [Shopify Docs](https://shopify.dev/docs)
- 💬 [Shopify Community](https://community.shopify.com/)
- 🐛 [GitHub Issues](https://github.com/shopify/shopify-app-template-remix)
- 🔗 [DeepAR Support](https://www.deepar.ai/support)

---

## Next Steps

After successful setup:

1. **Optimize models**
   - Compress GLB files
   - Test loading times
   - Monitor performance

2. **Enhance UI**
   - Add filtering/sorting
   - Implement batch operations
   - Add progress tracking

3. **Scale to production**
   - Set up monitoring
   - Configure backups
   - Implement caching

4. **Extend functionality**
   - Support multiple 3D APIs
   - Add model preview
   - Implement analytics

---

## File Checklist

Required files for full functionality:
- ✅ `app/routes/app/products/index.tsx`
- ✅ `app/routes/api/generate-3d-model.tsx`
- ✅ `app/routes/api/deepar-license.tsx`
- ✅ `extensions/3d-viewer/blocks/3d-viewer.liquid`
- ✅ `extensions/3d-viewer/assets/spark-integration.js`
- ✅ `extensions/3d-viewer/shopify.app.toml`
- ✅ `.env` (configured)
- ✅ `SETUP_3D_MODELS.md` (this document)

---

**Version:** 1.0.0  
**Last Updated:** February 2026  
**Author:** Your Team
