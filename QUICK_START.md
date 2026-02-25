# 🚀 3D Shopify Plugin - Quick Start

Get up and running in 5 minutes.

## Prerequisites
- Node.js 20+
- Shopify CLI installed
- Shopify development store
- API credentials (see below)

## 1. Install & Setup (2 min)
```bash
cd competitive-shareholder-app
npm install
cp .env.example .env
```

## 2. Configure Credentials (1 min)
Edit `.env`:
```
SHOPIFY_API_KEY=your_key
SHOPIFY_API_SECRET=your_secret
AI_3D_API_ENDPOINT=https://api.replicate.com/v1/predictions
AI_3D_API_KEY=your_replicate_key
DEEPAR_LICENSE_KEY=your_deepar_key
```

### Get Credentials
| Service | Link | What to Copy |
|---------|------|-------------|
| Shopify API | Partner Dashboard → Apps | API Key & Secret |
| Replicate | https://replicate.com | API Token |
| DeepAR | https://www.deepar.ai | License Key |

## 3. Start Dev Server (1 min)
```bash
npm run shopify app dev
```
Browser opens → Shopify admin dashboard automatically

## 4. Test (1 min)

### In Shopify Admin:
1. Navigate to **competitive-shareholder-app** → **Products**
2. Create test product with image
3. Select product checkbox
4. Click **"Generate 3D Models"**
5. Wait for generation

### On Storefront:
1. Go to product page
2. Find **"3D Viewer"** section
3. See 3D model rotating
4. Click **"Probar en Realidad Aumentada"** to test AR

## Common Commands
```bash
npm run build          # Build for production
npm run shopify app dev     # Start development server
npm run deploy         # Deploy to Shopify
npm run typecheck      # Check TypeScript
npm run lint          # Lint code
```

## Key Files
| File | Purpose |
|------|---------|
| `.env` | Your API credentials |
| `app/routes/app/products/index.tsx` | Admin UI |
| `app/routes/api/generate-3d-model.tsx` | Generation API |
| `extensions/3d-viewer/blocks/3d-viewer.liquid` | Storefront template |
| `extensions/3d-viewer/assets/spark-integration.js` | SparkJS + DeepAR |

## Troubleshooting

### "Model not displaying"
1. Check `.env` has all credentials
2. Verify product metafield has value
3. Check browser console for errors

### "Generation fails"
1. Verify API keys in `.env` are correct
2. Ensure product has valid image
3. Check API response in browser Network tab

### "DeepAR not working"
1. Verify license key matches domain
2. Allow camera permissions
3. Test in different browser

## Next Steps
1. Read **IMPLEMENTATION_GUIDE.md** for detailed setup
2. Read **3D_MODELS_README.md** for architecture
3. Read **SETUP_3D_MODELS.md** for step-by-step guide

## Help
- 📚 Docs: `IMPLEMENTATION_GUIDE.md`
- 🎯 Setup: `SETUP_3D_MODELS.md`
- 🏗️ Architecture: `3D_MODELS_README.md`
- ✅ Status: `COMPLETION_SUMMARY.md`

---

**That's it! You're ready to go. 🎉**

For detailed information, see the full documentation files.
