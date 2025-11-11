# Quick Start: AWS Deployment in 10 Steps

## **Step 1: Setup AWS CLI & EB CLI (5 min)**

```powershell
# Install EB CLI
pip install awsebcli

# Configure AWS
aws configure
# Enter your AWS credentials from IAM console

# Verify
aws s3 ls
```

---

## **Step 2: Create S3 Buckets (5 min)**

```powershell
# Create 3 S3 buckets (use unique suffix)
aws s3 mb s3://zoom-frontend-$(Get-Random)
aws s3 mb s3://zoom-submissions-$(Get-Random)
aws s3 mb s3://zoom-pdfs-$(Get-Random)

# Save the bucket names - you'll need them later
```

---

## **Step 3: Setup MongoDB Atlas (10 min)**

1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create free cluster
4. Create database user: `dbZoom` / `dbZoom123`
5. Add your IP to network access
6. Get connection string: `mongodb+srv://dbZoom:dbZoom123@cluster...`

**Save this connection string**

---

## **Step 4: Initialize Elastic Beanstalk (5 min)**

```powershell
cd c:\Users\micro\OneDrive\Desktop\ZOOM_PROJECT\CC-CP\backend

eb init -p "Node.js 18 running on 64bit Amazon Linux 2" zoom-app --region us-east-1

eb create zoom-backend-env --region us-east-1 --single

# Wait for deployment (~3 min)
eb status  # Should show "Green" when ready
```

---

## **Step 5: Set Backend Environment Variables (5 min)**

```powershell
eb setenv `
  NODE_ENV=production `
  PORT=8000 `
  MONGODB_URI="mongodb+srv://dbZoom:dbZoom123@cluster...com/zoom?retryWrites=true&w=majority" `
  JWT_SECRET="your-random-secret-32-chars-minimum" `
  AWS_REGION=us-east-1 `
  S3_BUCKET_SUBMISSIONS="zoom-submissions-xxxxx" `
  S3_BUCKET_PDFS="zoom-pdfs-xxxxx"

# Verify
eb status
```

---

## **Step 6: Update & Deploy Backend Code (15 min)**

**Option A: Manual Edit** (if you want to do it yourself)
1. Add S3 integration to `backend/src/controllers/code.controller.js` (see AWS-DEPLOYMENT-GUIDE.md)
2. Add health check to `backend/src/app.js`
3. Add upload route to `backend/src/routes/code.routes.js`

**Option B: I'll do it now**
- Just tell me to proceed and I'll apply all code changes automatically

For now, assuming Option A (you'll do manual edits), proceed with:

```powershell
# Install new S3 dependency
cd backend
npm install @aws-sdk/client-s3

# Test locally
npm run dev-no-db
# In another terminal: curl http://localhost:8000/health
# Should respond: {"status":"OK",...}

# Deploy to AWS
eb deploy
eb open  # Opens in browser - might show error (normal)
eb logs  # Check for errors
```

---

## **Step 7: Build & Deploy Frontend (10 min)**

```powershell
cd c:\Users\micro\OneDrive\Desktop\ZOOM_PROJECT\CC-CP\frontend

# Build production bundle
npm run build

# Upload to S3
$bucket = "zoom-frontend-xxxxx"  # Your actual bucket name
aws s3 sync .\build s3://$bucket --delete

# Enable static website hosting
aws s3 website s3://$bucket `
  --index-document index.html `
  --error-document index.html

# Set public read permissions
$policy = @{
    Version = "2012-10-17"
    Statement = @(
        @{
            Effect = "Allow"
            Principal = "*"
            Action = "s3:GetObject"
            Resource = "arn:aws:s3:::$bucket/*"
        }
    )
} | ConvertTo-Json

$policy | aws s3api put-bucket-policy --bucket $bucket --policy file:///dev/stdin

# Website is now live at: http://$bucket.s3-website-us-east-1.amazonaws.com
# (But use CloudFront next for HTTPS)
```

---

## **Step 8: Setup CloudFront for HTTPS (10 min)**

### Using AWS Console (easier):
1. Go to AWS Console → CloudFront → Create distribution
2. **Origin**: Select your S3 frontend bucket
3. **Origin access**: Block public access (use OAC)
4. **Viewer protocol**: Redirect HTTP to HTTPS
5. **Root object**: `index.html`
6. **Caching**: 24 hours
7. Click **Create distribution**
8. Wait 5 minutes for deployment
9. Copy CloudFront domain name (e.g., `d12345.cloudfront.net`)

Now frontend is live at: `https://d12345.cloudfront.net`

---

## **Step 9: Update CORS & Connect Frontend to Backend (5 min)**

### Get Backend URL:
```powershell
$backendUrl = eb open --print-url
Write-Host $backendUrl
# Example: https://zoom-backend-env.elasticbeanstalk.com
```

### Update Backend CORS:
Edit `backend/src/app.js` and replace CORS section:

```javascript
const corsOptions = {
    origin: [
        "http://localhost:3000",
        "https://d12345.cloudfront.net",  // Your CloudFront domain
    ],
    credentials: true
};
app.use(cors(corsOptions));
```

```powershell
# Re-deploy backend
eb deploy
```

### Update Frontend API URL:
Edit `frontend/src/config/api.js`:

```javascript
const API_BASE_URL = 
  process.env.NODE_ENV === 'production'
    ? 'https://zoom-backend-env.elasticbeanstalk.com'  // Your EB URL
    : 'http://localhost:8000';

export default API_BASE_URL;
```

```powershell
# Rebuild and re-deploy frontend
npm run build
aws s3 sync .\build s3://$bucket --delete
# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id XXXXX --paths "/*"
```

---

## **Step 10: Test Everything (10 min)**

```powershell
# Get URLs
$cloudfront = "https://d12345.cloudfront.net"
$backend = "https://zoom-backend-env.elasticbeanstalk.com"

# Test 1: Frontend loads
Start-Process $cloudfront

# Test 2: Backend health check
curl "$backend/health"
# Expected: {"status":"OK",...}

# Test 3: Manual API test
$body = @{
    name = "Test User"
    username = "testuser"
    password = "password123"
} | ConvertTo-Json

curl -Method POST -Uri "$backend/api/v1/users/register" -Body $body -ContentType "application/json"
```

### In Browser (after frontend loads):
1. ✅ **Sign Up**: Create new account
2. ✅ **Login**: Enter credentials → get JWT token
3. ✅ **Video Meet**: Create and join room
4. ✅ **Code Execution**: Write & execute code
5. ✅ **File Submit**: Submit code → verify appears in S3 bucket

```powershell
# Verify files uploaded to S3
aws s3 ls s3://zoom-submissions-xxxxx --recursive
```

---

## **Done! 🎉**

Your app is now live on AWS!

- **Frontend**: https://d12345.cloudfront.net
- **Backend**: https://zoom-backend-env.elasticbeanstalk.com
- **Files**: Submitted code in S3 bucket

---

## **Common Issues & Fixes**

| Issue | Fix |
|-------|-----|
| "Frontend shows 404" | Invalidate CloudFront: `aws cloudfront create-invalidation --distribution-id XXXXX --paths "/*"` |
| "CORS error in browser" | Update `corsOptions` in backend, redeploy `eb deploy` |
| "MongoDB connection failed" | Check MongoDB URI, verify IP whitelist in MongoDB Atlas |
| "S3 upload fails" | Check bucket names in environment variables match actual buckets |
| "Socket.io not connecting" | Ensure backend HTTPS, check CORS headers |

---

## **Next: Enable Auto-Deployment (Optional)**

Create `.github/workflows/deploy.yml` in your repo for automatic deployment on git push. See AWS-DEPLOYMENT-GUIDE.md for full GitHub Actions workflow.

---

## **Cost Tracker**

Your estimated monthly cost:
- EB (t3.micro): $10-20
- S3 storage + transfer: $5-10
- CloudFront: $10-15
- MongoDB Atlas (free tier): $0

**Total: ~$25-50/month**

---

**Questions?** Check AWS-DEPLOYMENT-GUIDE.md for detailed instructions, or DEPLOYMENT-CHECKLIST.md to track progress.
