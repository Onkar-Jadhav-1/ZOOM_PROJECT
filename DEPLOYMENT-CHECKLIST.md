# AWS Deployment Checklist

## Pre-Deployment (Local Setup)
- [ ] AWS account created
- [ ] AWS CLI installed and configured (`aws configure`)
- [ ] EB CLI installed (`pip install awsebcli`)
- [ ] Node.js v18+ and npm installed
- [ ] MongoDB Atlas account created with free cluster
- [ ] MongoDB connection string obtained
- [ ] All code reviewed and tested locally

## Phase 1: Code Preparation
- [ ] `backend/.env.example` created
- [ ] `frontend/.env.example` created
- [ ] S3 integration added to `backend/src/controllers/code.controller.js`
- [ ] Health check route added to `backend/src/app.js`
- [ ] Upload code route added to `backend/src/routes/code.routes.js`
- [ ] CORS properly configured
- [ ] Frontend updated with API URL configuration
- [ ] Backend tested locally: `npm run dev-no-db` → curl `http://localhost:8000/health`
- [ ] Frontend tested locally: `npm start` → page loads at `http://localhost:3000`

## Phase 2: AWS Infrastructure
- [ ] S3 bucket created for frontend uploads
- [ ] S3 bucket created for code submissions
- [ ] S3 bucket created for PDF storage
- [ ] S3 buckets configured for private access (block public)
- [ ] S3 versioning enabled on submissions bucket
- [ ] MongoDB connection verified (test connection from local machine)
- [ ] Elastic Beanstalk application initialized: `eb init`
- [ ] EB environment created: `eb create zoom-backend-env`
- [ ] EB health check status shows green

## Phase 3: Backend Deployment
- [ ] Environment variables set in EB: `eb setenv KEY=value`
- [ ] Backend code committed and pushed to git
- [ ] Backend deployed: `eb deploy`
- [ ] Deployment successful (check `eb status`)
- [ ] Health check endpoint accessible: `curl https://YOUR-EB-URL/health`
- [ ] API test successful: login/register works via API call

## Phase 4: Frontend Build & Deployment
- [ ] Frontend build successful: `npm run build` (no errors)
- [ ] Build folder created without errors (~5-10MB)
- [ ] Files uploaded to S3: `aws s3 sync ./build s3://bucket-name --delete`
- [ ] S3 static website hosting enabled
- [ ] S3 bucket policy allows public read access

## Phase 5: CloudFront & HTTPS
- [ ] CloudFront distribution created
- [ ] Origin set to S3 frontend bucket
- [ ] OAC configured to block direct S3 access
- [ ] Viewer protocol set to HTTPS redirect
- [ ] Root object set to `index.html`
- [ ] Distribution deployed and active (~5 min wait)
- [ ] CloudFront domain accessible (check status green)

## Phase 6: Integration Testing
- [ ] Frontend loads at CloudFront URL
- [ ] Sign-up workflow works (new user created in MongoDB)
- [ ] Login workflow works (JWT token received)
- [ ] Video meet room accessible
- [ ] Code execution works (run test code)
- [ ] Code submission to S3 works (file visible in S3 bucket)
- [ ] PDF save works (file in S3 PDF bucket)

## Phase 7: Domain & Custom HTTPS (Optional)
- [ ] Domain registered (if using custom domain)
- [ ] SSL certificate requested in AWS Certificate Manager
- [ ] Domain ownership verified (DNS CNAME added)
- [ ] Route 53 records created for backend (EB alias) and frontend (CloudFront alias)
- [ ] Custom domain accessible via HTTPS

## Phase 8: Security Hardening
- [ ] JWT_SECRET stored in AWS Secrets Manager
- [ ] MongoDB credentials stored in Secrets Manager or Parameter Store
- [ ] CORS origins restricted to allowed domains only
- [ ] S3 submission/PDF buckets have private access (no public read)
- [ ] IAM role/policy attached to EB instance (S3, Secrets Manager permissions)
- [ ] AWS credentials not hardcoded in code (using IAM role instead)

## Phase 9: Monitoring & Alerts
- [ ] CloudWatch logs accessible for backend
- [ ] CloudWatch alarm created for CPU > 70%
- [ ] CloudWatch alarm created for application errors
- [ ] Health check configured in EB (should show green)
- [ ] Auto-scaling configured (optional): min=1, max=3, target=70%

## Phase 10: CI/CD Pipeline (Optional)
- [ ] GitHub repository set to private (if needed)
- [ ] GitHub secrets created: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
- [ ] GitHub Actions workflow file created: `.github/workflows/deploy.yml`
- [ ] Test deployment via GitHub Actions (push to main branch)
- [ ] Verify auto-deployment works

## Post-Deployment
- [ ] Final end-to-end test: sign-up → login → video → code execution → file submit
- [ ] Database backup enabled (MongoDB Atlas automated backups)
- [ ] Cost estimation reviewed (should be ~$25-50/month)
- [ ] Documentation updated with deployment steps
- [ ] Team members have access to EB console and S3 buckets
- [ ] Rollback plan documented (how to revert if issues)

## Troubleshooting (if needed)
- [ ] Check `eb logs --stream` for backend errors
- [ ] Check CloudFront cache invalidation if frontend not updating
- [ ] Check CORS headers if frontend can't call backend
- [ ] Verify MongoDB URI is correct (test locally)
- [ ] Verify S3 bucket names in environment variables
- [ ] Check IAM role permissions for EB instance
- [ ] Verify CloudFront origin access is configured correctly

---

## Quick Command Reference

```powershell
# Local Testing
npm run dev-no-db            # Backend
npm start                    # Frontend
curl http://localhost:8000/health

# AWS CLI
aws configure
aws s3 ls
aws s3 mb s3://bucket-name
aws s3 sync ./build s3://bucket-name --delete

# Elastic Beanstalk
eb init -p "Node.js 18 running on 64bit Amazon Linux 2" zoom-app --region us-east-1
eb create zoom-backend-env --single
eb setenv NODE_ENV=production PORT=8000 MONGODB_URI="..." JWT_SECRET="..."
eb deploy
eb open
eb status
eb logs --stream
eb delete zoom-backend-env

# Frontend Build
cd frontend
npm install
npm run build
```

---

## Estimated Timeline
- **Phase 1 (Code Prep)**: 30 minutes
- **Phase 2 (AWS Setup)**: 45 minutes
- **Phase 3 (Backend Deploy)**: 20 minutes
- **Phase 4 (Frontend Deploy)**: 30 minutes
- **Phase 5 (CloudFront)**: 15 minutes (5 min wait for distribution)
- **Phase 6 (Testing)**: 30 minutes
- **Phase 7 (Domain - Optional)**: 20 minutes
- **Phase 8-10 (Security & Monitoring)**: 30 minutes

**Total: 3-4 hours for first deployment**

---

**Last Updated**: November 11, 2025
**Status**: Ready for deployment
