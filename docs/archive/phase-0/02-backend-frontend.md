> **Archived 2026-12-10.** Phase 0 setup notes (Phase 0 is complete). Kept for history only; do not plan or build from them.

# PHASE 0 — TUESDAY + WEDNESDAY: BACKEND & FRONTEND

## TUESDAY: EXPRESS BACKEND (Day 2)

### Deliverables
- ✅ Express app scaffolding (apps/api/)
- ✅ Health check endpoint `/health`
- ✅ Response envelope utility
- ✅ TypeScript configuration
- ✅ Auth middleware skeleton
- ✅ Error handling

### Setup

1. **Install dependencies** (in apps/api/):
```bash
cd apps/api
npm install express dotenv typescript ts-node @types/express @types/node
npm install --save-dev @types/node
```

2. **Run locally**:
```bash
npm run dev
# Expected: ✅ API running on http://localhost:3000
```

3. **Test health check**:
```bash
curl http://localhost:3000/health
# Expected: {"success":true,"data":{"status":"ok","version":"0.1.0"},...}
```

### Files Created
- `apps/api/src/index.ts` - Main Express app
- `apps/api/src/lib/response.ts` - Response envelope
- `apps/api/tsconfig.json` - TypeScript config

---

## WEDNESDAY: REACT FRONTEND (Day 3)

### Deliverables
- ✅ React + TypeScript setup
- ✅ Login page component
- ✅ Tailwind CSS configured
- ✅ Router scaffolding
- ✅ PWA manifest (placeholder)

### Setup

1. **Install dependencies** (in apps/web/):
```bash
cd apps/web
npm install react react-dom react-router-dom zustand
npm install -D vite @vitejs/plugin-react typescript
```

2. **Create vite.config.ts**:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 }
});
```

3. **Create index.html** (in apps/web/):
```html
<!DOCTYPE html>
<html>
  <head>
    <title>Gennexa Atlas</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

4. **Run locally**:
```bash
npm run dev
# Expected: ✅ Local: http://localhost:5173
```

5. **Test in browser**:
   - Open http://localhost:5173
   - Should see login page with "Gennexa Atlas" title
   - Email/password inputs render
   - Submit button is functional

### Files Created
- `apps/web/src/pages/Login.tsx` - Login component
- `apps/web/tsconfig.json` - TypeScript config
- (vite.config.ts and index.html to be created)

---

## Testing Checklist

### Backend (Tuesday)
- [ ] Health check returns JSON with `success: true`
- [ ] Response envelope format correct
- [ ] 404 handling works
- [ ] Error handling doesn't crash server
- [ ] TypeScript compiles without errors

### Frontend (Wednesday)
- [ ] Login page renders on desktop (1280x800)
- [ ] Login page renders on mobile (375x812)
- [ ] Form inputs accept text
- [ ] Submit button is clickable
- [ ] TypeScript compiles without errors

---

## Next Steps
- Thursday: Integrations (WATI, Gmail, Vault)
- Friday: CI/CD + Final verification
