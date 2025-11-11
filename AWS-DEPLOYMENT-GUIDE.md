# AWS Deployment Guide - Complete Step-by-Step

## Project Overview
- **Frontend**: React app (port 3000)
- **Backend**: Node.js Express (port 8000)
- **Database**: MongoDB (Atlas or AWS DocumentDB)
- **Core Features**: Video meet (Socket.io), code execution, PDF generation, file uploads to S3

---

## Recommended Deployment Architecture

### **OPTION A: Quick & Simple (Recommended for MVP)**
- **Backend**: AWS Elastic Beanstalk (managed Node.js)
- **Frontend**: AWS S3 + CloudFront (static hosting + CDN)
- **Database**: MongoDB Atlas (free tier available)
- **File Storage**: AWS S3
- **Estimated Cost**: $10-50/month

### **OPTION B: Production-Grade (Recommended for scale)**
- **Backend**: ECS Fargate (containerized, auto-scaling)
- **Frontend**: S3 + CloudFront + AWS Amplify
- **Database**: AWS DocumentDB (managed MongoDB-compatible)
- **File Storage**: AWS S3
- **CI/CD**: GitHub Actions → ECR → ECS
- **Estimated Cost**: $50-200/month

**→ We'll use OPTION A (Elastic Beanstalk) as it's simpler and sufficient for your project.**

---

## Prerequisites

### 1. AWS Account & CLI Setup
```powershell
# Install AWS CLI v2 (if not already installed)
# Download from: https://awscli.amazonaws.com/AWSCLIV2.msi

# Configure AWS CLI
aws configure
# Enter:
# - AWS Access Key ID: [from AWS Console IAM]
# - AWS Secret Access Key: [from AWS Console IAM]
# - Default region: us-east-1
# - Default output format: json

# Verify setup
aws s3 ls
```

### 2. Install Required Tools
```powershell
# Install EB CLI (for Elastic Beanstalk)
pip install awsebcli

# Verify Node.js and npm
node --version    # Should be v18+
npm --version     # Should be v9+

# Install Docker Desktop (optional for Option B)
# Download from: https://www.docker.com/products/docker-desktop
```

### 3. Create AWS Credentials
- Go to AWS Console → IAM → Users → Create User
- Attach policies: `AdministratorAccess` (for now; restrict later)
- Create Access Keys and save them securely

---

## **STEP-BY-STEP DEPLOYMENT (OPTION A - Elastic Beanstalk)**

### **PHASE 1: Prepare Local Code (30 min)**

#### Step 1.1: Update Backend Code
1. Add S3 file upload support:
   ```powershell
   cd backend
   npm install @aws-sdk/client-s3
   ```

2. Create/update environment variables file:
   - Create `backend/.env.example`:
     ```
     NODE_ENV=production
     PORT=8000
     MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
     JWT_SECRET=your-super-secret-key-change-this
     AWS_REGION=us-east-1
     S3_BUCKET_SUBMISSIONS=zoom-submissions-YOUR_SUFFIX
     S3_BUCKET_PDFS=zoom-pdfs-YOUR_SUFFIX
     ```

3. Create `backend/.env` locally (copy from `.env.example` and fill in real values)

#### Step 1.2: Update Frontend Code
1. Create `frontend/src/config.js`:
   ```javascript
   const config = {
     development: {
       API_URL: 'http://localhost:8000'
     },
     production: {
       API_URL: process.env.REACT_APP_API_URL || 'https://your-backend-url.elasticbeanstalk.com'
     }
   };
   
   export default config[process.env.NODE_ENV || 'development'];
   ```

2. Update `frontend/.env.example`:
   ```
   REACT_APP_API_URL=https://your-eb-url.elasticbeanstalk.com
   ```

3. Create `frontend/.env` locally

#### Step 1.3: Test Locally
```powershell
# Terminal 1: Backend
cd backend
npm run dev-no-db    # or npm run dev if DB available

# Terminal 2: Frontend
cd frontend
npm start

# Visit http://localhost:3000 - test login, video meet, code execution
```

---

### **PHASE 2: Set Up AWS Resources (45 min)**

#### Step 2.1: Create S3 Buckets
```powershell
# Create frontend bucket
$frontendBucket = "zoom-frontend-$(Get-Random)"
aws s3 mb s3://$frontendBucket --region us-east-1

# Create submissions bucket
$submissionsBucket = "zoom-submissions-$(Get-Random)"
aws s3 mb s3://$submissionsBucket --region us-east-1

# Create PDFs bucket
$pdfsBucket = "zoom-pdfs-$(Get-Random)"
aws s3 mb s3://$pdfsBucket --region us-east-1

# Block public access on submissions and PDFs (keep them private)
aws s3api put-public-access-block `
  --bucket $submissionsBucket `
  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

aws s3api put-public-access-block `
  --bucket $pdfsBucket `
  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

# Enable versioning on submissions bucket (for recovery)
aws s3api put-bucket-versioning `
  --bucket $submissionsBucket `
  --versioning-configuration Status=Enabled

echo "Frontend bucket: $frontendBucket"
echo "Submissions bucket: $submissionsBucket"
echo "PDFs bucket: $pdfsBucket"
```

#### Step 2.2: Set Up MongoDB
**Option A: MongoDB Atlas (free, cloud-hosted)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account → Create cluster (free tier)
3. Create database user (username: dbZoom, password: dbZoom123)
4. Get connection string: `mongodb+srv://dbZoom:dbZoom123@cluster.mongodb.net/zoom`
5. Add your IP to network access (or allow all for now)

**Option B: AWS DocumentDB (if you prefer AWS-managed)**
1. AWS Console → DocumentDB → Create cluster
2. Wait 10 minutes for provisioning
3. Get connection string from cluster details

**Save your MongoDB URI for later.**

#### Step 2.3: Create Elastic Beanstalk Application
```powershell
cd backend

# Initialize EB application
eb init -p "Node.js 18 running on 64bit Amazon Linux 2" zoom-app --region us-east-1

# Verify initialization
# Should create .ebextensions folder and .elasticbeanstalk/config.yml

# Create environment
eb create zoom-backend-env --region us-east-1 --single

# Wait for environment to be created (2-5 minutes)
# Monitor: eb status
# Open: eb open  (opens app in browser - should error, that's OK for now)
```

#### Step 2.4: Configure Elastic Beanstalk Environment Variables
```powershell
# Using EB CLI
eb setenv `
  NODE_ENV=production `
  PORT=8000 `
  MONGODB_URI="mongodb+srv://dbZoom:dbZoom123@cluster.mongodb.net/zoom" `
  JWT_SECRET="your-secure-random-secret-key-32-chars-minimum" `
  AWS_REGION=us-east-1 `
  S3_BUCKET_SUBMISSIONS=$submissionsBucket `
  S3_BUCKET_PDFS=$pdfsBucket

# Alternatively, use AWS Console:
# EB Console → Environment → Configuration → Software → Environment properties
```

---

### **PHASE 3: Modify Backend Code for AWS (1 hour)**

#### Step 3.1: Add S3 Upload Functionality to Code Controller
Replace `backend/src/controllers/code.controller.js` with S3 integration:

```javascript
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import CodeSession from '../models/codeSession.model.js';

const s3Client = new S3Client({ 
  region: process.env.AWS_REGION || 'us-east-1' 
});

export const executeCode = async (req, res) => {
    const { code, language } = req.body;
    
    try {
        const tempDir = './temp';
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir);
        }
        
        let command = '';
        let filename = '';
        
        switch (language) {
            case 'javascript':
                filename = `temp_${uuidv4()}.js`;
                fs.writeFileSync(path.join(tempDir, filename), code);
                command = `node "${path.join(tempDir, filename)}"`;
                break;
            case 'python':
                filename = `temp_${uuidv4()}.py`;
                fs.writeFileSync(path.join(tempDir, filename), code);
                command = `python "${path.join(tempDir, filename)}"`;
                break;
            case 'java':
                filename = `Main.java`;
                const javaCode = code.replace(/public\s+class\s+\w+/g, 'public class Main');
                fs.writeFileSync(path.join(tempDir, filename), javaCode);
                command = `cd "${tempDir}" && javac Main.java && java Main`;
                break;
            case 'cpp':
                filename = `temp_${uuidv4()}.cpp`;
                fs.writeFileSync(path.join(tempDir, filename), code);
                command = `cd "${tempDir}" && g++ "${filename}" -o "${filename.replace('.cpp', '.exe')}" && "${filename.replace('.cpp', '.exe')}"`;
                break;
            case 'c':
                filename = `temp_${uuidv4()}.c`;
                fs.writeFileSync(path.join(tempDir, filename), code);
                command = `cd "${tempDir}" && gcc "${filename}" -o "${filename.replace('.c', '.exe')}" && "${filename.replace('.c', '.exe')}"`;
                break;
            default:
                return res.status(400).json({ error: 'Unsupported language' });
        }
        
        exec(command, { timeout: 10000 }, async (error, stdout, stderr) => {
            try {
                if (fs.existsSync(path.join(tempDir, filename))) {
                    fs.unlinkSync(path.join(tempDir, filename));
                }
                if (language === 'java' && fs.existsSync(path.join(tempDir, 'Main.class'))) {
                    fs.unlinkSync(path.join(tempDir, 'Main.class'));
                }
                if ((language === 'cpp' || language === 'c')) {
                    const exeFile = path.join(tempDir, filename.replace(/\.(cpp|c)$/, '.exe'));
                    if (fs.existsSync(exeFile)) {
                        fs.unlinkSync(exeFile);
                    }
                }
            } catch (cleanupError) {
                console.log('Cleanup error:', cleanupError.message);
            }
            
            if (error) {
                const errorMessage = stderr || error.message;
                return res.json({ output: `Error: ${errorMessage}` });
            }
            
            res.json({ output: stdout || 'Code executed successfully' });
        });
    } catch (err) {
        res.status(500).json({ error: 'Code execution failed', details: err.message });
    }
};

export const savePDF = async (req, res) => {
    try {
        const { username, language, code } = req.body;
        const file = req.file;
        
        if (!file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        const sessionId = uuidv4();
        const s3Key = `pdfs/${username}/${sessionId}.pdf`;
        
        // Upload to S3
        const uploadParams = {
            Bucket: process.env.S3_BUCKET_PDFS,
            Key: s3Key,
            Body: file.buffer,
            ContentType: 'application/pdf'
        };
        
        await s3Client.send(new PutObjectCommand(uploadParams));
        
        // Save to database
        const codeSession = new CodeSession({
            username,
            code,
            language,
            pdfUrl: `s3://${process.env.S3_BUCKET_PDFS}/${s3Key}`,
            s3Key
        });
        
        await codeSession.save();
        
        res.status(201).json({ 
            message: 'PDF saved successfully',
            s3Key,
            pdfUrl: codeSession.pdfUrl
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save PDF', details: err.message });
    }
};

export const getUserPDFs = async (req, res) => {
    try {
        const { username } = req.params;
        const pdfs = await CodeSession.find({ username }).sort({ createdAt: -1 });
        res.json(pdfs);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch PDFs', details: err.message });
    }
};

export const uploadCodeFile = async (req, res) => {
    try {
        const { username, code, language } = req.body;
        
        if (!code || !language || !username) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        const sessionId = uuidv4();
        const s3Key = `submissions/${username}/${sessionId}_${language}.txt`;
        
        // Upload to S3
        const uploadParams = {
            Bucket: process.env.S3_BUCKET_SUBMISSIONS,
            Key: s3Key,
            Body: code,
            ContentType: 'text/plain',
            Metadata: {
                'username': username,
                'language': language,
                'timestamp': new Date().toISOString()
            }
        };
        
        await s3Client.send(new PutObjectCommand(uploadParams));
        
        res.status(201).json({
            message: 'Code submitted successfully',
            s3Key,
            submissionUrl: `s3://${process.env.S3_BUCKET_SUBMISSIONS}/${s3Key}`
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to submit code', details: err.message });
    }
};
```

#### Step 3.2: Add Health Check Route
Add to `backend/src/app.js` (after line with `app.use(express.urlencoded(...))`:

```javascript
// Health check endpoint for load balancer
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
    res.json({ message: 'Zoom Backend API is running' });
});
```

#### Step 3.3: Add Upload Route to Code Routes
Update `backend/src/routes/code.routes.js`:

```javascript
import express from 'express';
import { executeCode, savePDF, getUserPDFs, uploadCodeFile } from '../controllers/code.controller.js';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/execute', executeCode);
router.post('/save-pdf', upload.single('pdf'), savePDF);
router.get('/user-pdfs/:username', getUserPDFs);
router.post('/upload', uploadCodeFile);  // NEW: Submit code file to S3

export default router;
```

#### Step 3.4: Update package.json
Ensure `backend/package.json` has correct start script:

```json
"scripts": {
  "dev": "nodemon src/app.js",
  "dev-no-db": "nodemon src/app-no-db.js",
  "start": "node src/app.js",
  "start-no-db": "node src/app-no-db.js",
  "prod": "node src/app.js"
}
```

---

### **PHASE 4: Deploy Backend (20 min)**

#### Step 4.1: Commit Changes
```powershell
cd backend

# Test locally first
npm run dev-no-db
# In another terminal: curl http://localhost:8000/health

# Then deploy
eb deploy

# Monitor deployment
eb status
eb logs

# Open in browser
eb open
```

#### Step 4.2: Verify Backend is Running
```powershell
# Get EB URL
$ebUrl = eb open --print-url

# Test health endpoint
curl "$ebUrl/health"

# Expected response:
# {"status":"OK","timestamp":"2025-11-11T..."}
```

---

### **PHASE 5: Build & Deploy Frontend (30 min)**

#### Step 5.1: Update Frontend Code
Update `frontend/src/App.js` to use config:

```javascript
import './App.css';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import LandingPage from './pages/landing';
import Authentication from './pages/authentication';
import { AuthProvider } from './contexts/AuthContext';
import VideoMeetComponent from './pages/VideoMeet';
import HomeComponent from './pages/home';
import History from './pages/history';

function App() {
  return (
    <div className="App">
      <Router>
        <AuthProvider>
          <Routes>
            <Route path='/' element={<LandingPage />} />
            <Route path='/auth' element={<Authentication />} />
            <Route path='/home' element={<HomeComponent />} />
            <Route path='/history' element={<History />} />
            <Route path='/:url' element={<VideoMeetComponent />} />
          </Routes>
        </AuthProvider>
      </Router>
    </div>
  );
}

export default App;
```

Ensure `AuthContext.jsx` uses correct API URL (should already work if you set REACT_APP_API_URL).

#### Step 5.2: Build Frontend
```powershell
cd frontend

# Create production build
npm run build

# This creates a 'build' folder with optimized static files
# Verify build succeeded (should be ~5-10MB)
```

#### Step 5.3: Upload Frontend to S3
```powershell
# Set your frontend bucket name
$frontendBucket = "zoom-frontend-xxxxx"  # From Step 2.1

# Upload all files
aws s3 sync .\build s3://$frontendBucket --delete --acl public-read

# Verify upload
aws s3 ls s3://$frontendBucket

# Set bucket for static website hosting
aws s3 website s3://$frontendBucket `
  --index-document index.html `
  --error-document index.html

# Create bucket policy for public read access
$policy = @{
    Version = "2012-10-17"
    Statement = @(
        @{
            Effect = "Allow"
            Principal = "*"
            Action = "s3:GetObject"
            Resource = "arn:aws:s3:::$frontendBucket/*"
        }
    )
} | ConvertTo-Json

$policy | aws s3api put-bucket-policy --bucket $frontendBucket --policy file:///dev/stdin
```

#### Step 5.4: Set Up CloudFront (HTTPS Distribution)
```powershell
# Use AWS Console for this (easier):
# 1. AWS Console → CloudFront → Create distribution
# 2. Origin: S3 bucket ($frontendBucket)
# 3. Origin access: Block public access, use OAC
# 4. Viewer protocol: Redirect HTTP to HTTPS
# 5. Caching: 24 hours (or adjust as needed)
# 6. Root object: index.html
# 7. Create distribution

# After creation (~5 min), note CloudFront domain name
# e.g., d1234567890.cloudfront.net
```

---

### **PHASE 6: Connect Frontend to Backend (10 min)**

#### Step 6.1: Update CORS in Backend
Update `backend/src/app.js`:

```javascript
import cors from "cors";

const corsOptions = {
    origin: [
        "http://localhost:3000",  // Local dev
        "https://d1234567890.cloudfront.net",  // Replace with your CloudFront domain
        "https://yourdomain.com"  // If using custom domain
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
```

#### Step 6.2: Update Frontend Backend URL
Create `frontend/src/config/api.js`:

```javascript
const API_BASE_URL = 
  process.env.NODE_ENV === 'production'
    ? process.env.REACT_APP_API_URL || 'https://zoom-backend-env.elasticbeanstalk.com'
    : 'http://localhost:8000';

export default API_BASE_URL;
```

Use in components:
```javascript
import API_BASE_URL from '../config/api';

// In components:
axios.post(`${API_BASE_URL}/api/v1/users/login`, {
  username,
  password
});
```

---

### **PHASE 7: Set Up HTTPS with Custom Domain (Optional - 20 min)**

#### Step 7.1: Register Domain (if needed)
- Route 53, GoDaddy, Namecheap, etc.
- Point nameservers to Route 53 or your provider

#### Step 7.2: Request SSL Certificate
```powershell
# AWS Console → Certificate Manager → Request certificate
# Domain: yourdomain.com, www.yourdomain.com
# Choose DNS validation
# Verify domain ownership (add CNAME record)
```

#### Step 7.3: Create Route 53 Records
```powershell
# For Elastic Beanstalk backend:
# Create A record → Alias → Select EB environment

# For CloudFront frontend:
# Create A record → Alias → Select CloudFront distribution
```

---

### **PHASE 8: Test Complete Deployment (30 min)**

#### Step 8.1: Test Frontend
1. Visit CloudFront URL: `https://d1234567890.cloudfront.net`
2. Should load React app
3. Test sign-up with new username/password
4. Test login
5. Verify MongoDB has new user

#### Step 8.2: Test Backend API
```powershell
$backendUrl = "https://zoom-backend-env.elasticbeanstalk.com"

# Test health
curl "$backendUrl/health"

# Test sign-up
$body = @{
    name = "Test User"
    username = "testuser123"
    password = "password123"
} | ConvertTo-Json

curl -Method POST `
  -Uri "$backendUrl/api/v1/users/register" `
  -Body $body `
  -ContentType "application/json"
```

#### Step 8.3: End-to-End Test (Critical)
1. **Sign-Up**: Create new account via frontend
2. **Login**: Verify JWT token received
3. **Video Meet**: Join a room
4. **Code Execution**: Write code, execute it
5. **File Submit**: Submit code file → verify it appears in S3 bucket

```powershell
# Verify files in S3
aws s3 ls s3://zoom-submissions-xxxxx --recursive
```

#### Step 8.4: Check Logs
```powershell
# Backend logs
eb logs
eb logs --stream

# Frontend errors (check browser console)
# CloudWatch logs (AWS Console)
```

---

### **PHASE 9: Secure & Monitor (20 min)**

#### Step 9.1: Store Secrets Safely
```powershell
# Move secrets to AWS Secrets Manager
aws secretsmanager create-secret `
  --name zoom-secrets `
  --secret-string '{
    "mongodb_uri": "mongodb+srv://...",
    "jwt_secret": "your-secret-key"
  }'

# Update EB environment to use Secrets Manager
# (Configure in .ebextensions or console)
```

#### Step 9.2: Enable CloudWatch Monitoring
```powershell
# EB automatically sends logs to CloudWatch
# View: AWS Console → CloudWatch → Log Groups → /aws/elasticbeanstalk/...

# Create alarm for CPU
aws cloudwatch put-metric-alarm `
  --alarm-name zoom-backend-cpu `
  --alarm-description "Alert when CPU > 70%" `
  --metric-name CPUUtilization `
  --namespace AWS/ElasticBeanstalk `
  --statistic Average `
  --period 300 `
  --threshold 70 `
  --comparison-operator GreaterThanThreshold
```

#### Step 9.3: Enable Auto-Scaling (Optional)
```powershell
# EB Console → Environment → Capacity → Auto Scaling
# Set min: 1, max: 3, target: 70% CPU
```

---

## **PHASE 10: CI/CD Pipeline (GitHub Actions) - Optional but Recommended**

#### Step 10.1: Create GitHub Secrets
1. Go to GitHub repo → Settings → Secrets → New secret
2. Add:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `AWS_REGION` = us-east-1
   - `EB_APPLICATION` = zoom-app
   - `EB_ENVIRONMENT` = zoom-backend-env

#### Step 10.2: Create GitHub Actions Workflow
Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to AWS

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Deploy Backend with EB
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          AWS_DEFAULT_REGION: ${{ secrets.AWS_REGION }}
        run: |
          pip install awsebcli
          cd backend
          npm install
          eb deploy ${{ secrets.EB_ENVIRONMENT }}
      
      - name: Build and Deploy Frontend
        run: |
          cd frontend
          npm install
          npm run build
          aws s3 sync ./build s3://zoom-frontend-xxxxx --delete
          aws cloudfront create-invalidation --distribution-id XXXXX --paths "/*"
```

---

## **Quick Reference: Commands Cheat Sheet**

```powershell
# AWS Setup
aws configure
aws s3 ls

# EB Commands
eb init -p "Node.js 18 running on 64bit Amazon Linux 2" zoom-app --region us-east-1
eb create zoom-backend-env --single
eb deploy
eb open
eb status
eb logs --stream
eb setenv VAR=value

# S3 Commands
aws s3 mb s3://bucket-name
aws s3 sync ./build s3://bucket-name --delete
aws s3 ls s3://bucket-name --recursive

# Frontend Build
npm run build
```

---

## **Troubleshooting**

| Problem | Solution |
|---------|----------|
| "eb init not found" | `pip install awsebcli` |
| "CORS error" | Update CORS allowed origins in backend `app.js` |
| "MongoDB connection failed" | Check MongoDB URI, network access |
| "Files not uploading to S3" | Verify IAM role has S3 permissions |
| "Socket.io not connecting" | Check HTTPS vs HTTP, CORS headers |
| "Frontend shows 404" | Check CloudFront cache, invalidate if needed |

---

## **Cost Estimation**

| Service | Tier | Est. Monthly Cost |
|---------|------|------------------|
| Elastic Beanstalk | t3.micro + 1 environment | $10-20 |
| S3 | 10GB storage + data transfer | $5-10 |
| MongoDB Atlas | Free tier (512MB) | $0 |
| CloudFront | 100GB/month | $10-15 |
| Route 53 | Hosted zone | $0.50 |
| **Total** | - | **$25-50/month** |

---

## **Next Steps**

1. ✅ Set up AWS account and CLI
2. ✅ Create S3 buckets
3. ✅ Set up MongoDB
4. ✅ Initialize Elastic Beanstalk
5. ✅ Update backend code (S3 integration, health check)
6. ✅ Deploy backend
7. ✅ Build and deploy frontend
8. ✅ Test end-to-end
9. ✅ Set up domain & HTTPS
10. ✅ Enable monitoring

---

## **Support & Resources**

- **AWS EB Docs**: https://docs.aws.amazon.com/elasticbeanstalk/
- **S3 Upload Guide**: https://docs.aws.amazon.com/AmazonS3/latest/userguide/
- **MongoDB Atlas**: https://www.mongodb.com/docs/atlas/
- **CloudFront Docs**: https://docs.aws.amazon.com/cloudfront/

**Estimated total time: 3-4 hours for first deployment**
