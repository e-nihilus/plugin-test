# Shopify 3D Models Plugin

A complete Shopify app that enables:
1. **AI-powered 3D model generation** from product images
2. **SparkJS integration** for 3D model visualization in product galleries
3. **DeepAR integration** for virtual try-on (VTO) experiences

## Features

✨ **3D Model Generation**
- Select products from Shopify admin
- Automatically generate GLB 3D models from product images
- Store model URLs in product metafields

📱 **Storefront Display**
- Display 3D models in product galleries using SparkJS
- Rotate models with smooth animations
- Responsive design for mobile, tablet, and desktop

🎯 **Virtual Try-On (VTO)**
- One-click AR try-on with DeepAR
- Real-time facial tracking
- Camera permission handling

🔧 **Developer Friendly**
- Built with Remix and React
- GraphQL mutations for Shopify Admin API
- TypeScript support
- Modular architecture

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│ Shopify Admin - Product Selection UI                     │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ /api/generate-3d-model - Process & Call AI API           │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ External AI API (Replicate/RunwayML) - Generate GLB      │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ Shopify Admin API - Save URL to Metafield                │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────┐
│ Theme Extension - Storefront Display                      │
├──────────────────────────────────────────────────────────┤
│ ┌──────────────────┐         ┌──────────────────┐       │
│ │ SparkJS          │         │ DeepAR           │       │
│ │ 3D Visualization │         │ Virtual Try-On   │       │
│ └──────────────────┘         └──────────────────┘       │
└──────────────────────────────────────────────────────────┘
```

## Directory Structure

```
.
├── app/
│   ├── routes/
│   │   ├── app/
│   │   │   └── products/
│   │   │       └── index.tsx          # Product selection UI
│   │   └── api/
│   │       ├── generate-3d-model.tsx  # 3D generation API
│   │       └── deepar-license.tsx     # DeepAR license endpoint
│   ├── shopify.server.ts              # Shopify auth & admin client
│   └── root.tsx                       # App layout
│
├── extensions/
│   └── 3d-viewer/
│       ├── shopify.app.toml           # Extension metadata
│       ├── blocks/
│       │   └── 3d-viewer.liquid       # Storefront template
│       └── assets/
│           └── spark-integration.js   # SparkJS + DeepAR logic
│
├── SETUP_3D_MODELS.md                 # Setup guide
├── 3D_MODELS_README.md                # This file
└── .env.example                       # Environment variables template
```

## Quick Start

### 1. Clone & Install
```bash
cd competitive-shareholder-app
npm install
```

### 2. Set Environment Variables
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Run Development Server
```bash
npm run shopify app dev
```

### 4. Access the App
Open the app in your Shopify admin dashboard at `/admin/apps/competitive-shareholder-app`

### 5. Generate 3D Models
1. Go to **Products** tab in the app
2. Select products
3. Click **Generate 3D Models**

## Configuration

### Required Credentials

**Shopify**
- API Key & Secret from Shopify Partner Dashboard

**3D Generation API** (choose one)
- Replicate: https://replicate.com/
- RunwayML: https://runwayml.com/
- Custom API endpoint

**DeepAR**
- License key from https://www.deepar.ai/

### Optional Configuration

**Multiple Store Support**
If managing multiple Shopify stores:
```json
DEEPAR_SHOP_LICENSES = {
  "store1.myshopify.com": "license1_key",
  "store2.myshopify.com": "license2_key"
}
```

## API Integration

### 3D Generation API Expected Response

Your AI API endpoint should accept:
```json
{
  "image_url": "https://example.com/product.jpg",
  "output_format": "glb"
}
```

And return:
```json
{
  "model_url": "https://cdn.example.com/models/product-123.glb"
}
```

Adjust `/app/routes/api/generate-3d-model.tsx` to match your API schema.

### Metafield Schema

The plugin stores model URLs in:
- **Namespace**: `3d_app`
- **Key**: `model_url`
- **Type**: Single line text
- **Example value**: `https://cdn.example.com/models/product-123.glb`

## Frontend Integration

### For Theme Developers

To add the 3D viewer to your theme:

1. **Automatic** (Recommended):
   - Theme Extension handles injection
   - No theme code modifications needed

2. **Manual** (if not using Theme Extension):
   ```liquid
   <!-- Add to your product page template -->
   {% section 'apps' %}
   ```

### Accessing 3D Models in Theme

In Liquid templates:
```liquid
{{ product.metafields.3d_app.model_url }}
```

## Customization

### Styling
Modify `/extensions/3d-viewer/blocks/3d-viewer.liquid` for CSS changes

### JavaScript Logic
Edit `/extensions/3d-viewer/assets/spark-integration.js` for:
- Model loading behavior
- Camera positioning
- VTO configurations
- Effect selections

### Model Formats
Currently supports: **GLB**, **GLTF**

To add additional formats:
1. Modify `spark-integration.js` loader
2. Update AI API configuration
3. Test with different formats

## Testing

### Local Testing
```bash
npm run shopify app dev
# Opens ngrok tunnel to your local dev server
# Test in actual Shopify store
```

### Product Testing
1. Create test products with images
2. Generate 3D models
3. View on product page
4. Test VTO on mobile (requires real device or mobile emulation)

## Troubleshooting

### Generation Fails
- **Check**: AI API credentials in `.env`
- **Check**: Product has valid image
- **Check**: API response format matches expected schema

### Models Not Displaying
- **Check**: Metafield contains valid URL
- **Check**: CORS enabled on CDN
- **Check**: Browser console for JavaScript errors

### DeepAR Issues
- **Check**: License key is valid for domain
- **Check**: Camera permissions granted
- **Check**: DeepAR library loaded (Network tab)

### Performance Issues
- **Optimize**: 3D models file size (< 5MB)
- **Use**: CDN with gzip compression
- **Consider**: Lower quality models for mobile

## Security Considerations

- ✅ **API Keys**: Never commit `.env` files
- ✅ **CORS**: Restrict origins in production
- ✅ **HTTPS**: All URLs must be HTTPS
- ✅ **Rate Limiting**: Implement on generation endpoint
- ✅ **Input Validation**: Validate all API inputs

## Performance Tips

1. **Model Optimization**
   - Keep GLB files under 5MB
   - Use compression tools (gltf-transform, Draco)
   - Host on CDN with edge caching

2. **Loading**
   - Implement lazy loading for models
   - Use progress indicators
   - Cache models client-side

3. **Mobile**
   - Use lower-resolution models for mobile
   - Optimize canvas rendering
   - Test on real devices

## Production Deployment

### Before Going Live
- [ ] Get commercial DeepAR license
- [ ] Switch to production Shopify store
- [ ] Set up error monitoring
- [ ] Configure CDN with proper CORS
- [ ] Test on multiple devices
- [ ] Load test generation API
- [ ] Set up automated backups

### Environment Setup
```bash
NODE_ENV=production
SHOPIFY_API_KEY=prod_key
SHOPIFY_API_SECRET=prod_secret
AI_3D_API_KEY=prod_key
DEEPAR_LICENSE_KEY=prod_license
# ... other production configs
```

## Support & Documentation

- 📚 [Shopify Theme Extensions](https://shopify.dev/docs/themes/app-extensions)
- 📚 [SparkJS Docs](https://docs.sparkjs.dev)
- 📚 [DeepAR Web SDK](https://www.deepar.ai/docs/web)
- 📚 [Shopify Liquid](https://shopify.dev/docs/api/liquid)
- 📚 [Shopify Admin API](https://shopify.dev/docs/api/admin-graphql)

## License

[Add your license here]

## Contributing

[Add contribution guidelines here]

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for version history.
