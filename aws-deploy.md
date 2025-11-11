# AWS Deployment Guide

## Prerequisites
1. AWS Account with appropriate permissions
2. AWS CLI installed and configured
3. Node.js and npm installed

## AWS Services Required

### 1. Amazon S3 (for PDF storage)
```bash
# Create S3 bucket
aws s3 mb s3://your-video-app-pdfs --region us-east-1
```

### 2. Amazon EC2 (for backend hosting)
- Launch EC2 instance (t3.micro for testing)
- Install Node.js, npm, and required compilers
- Configure security groups for ports 8000, 80, 443

### 3. Amazon RDS or MongoDB Atlas (database)
- Use existing MongoDB Atlas or create RDS instance

### 4. Amazon CloudFront (CDN for frontend)
- Create distribution for S3 bucket hosting React app

## Deployment Steps

### Backend Deployment (EC2)
1. SSH into EC2 instance
2. Clone repository
3. Install dependencies: `npm install`
4. Install compilers:
   ```bash
   sudo apt update
   sudo apt install nodejs npm python3 openjdk-11-jdk gcc g++
   ```
5. Set environment variables in `.env`
6. Start with PM2: `pm2 start src/app.js`

### Frontend Deployment (S3 + CloudFront)
1. Build React app: `npm run build`
2. Upload to S3: `aws s3 sync build/ s3://your-frontend-bucket`
3. Configure CloudFront distribution

### Environment Variables (.env)
```
MONGODB_URI=your_mongodb_connection_string
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-video-app-pdfs
JWT_SECRET=your_jwt_secret
PORT=8000
```

## Security Considerations
- Use IAM roles instead of hardcoded credentials
- Enable HTTPS with SSL certificates
- Configure CORS properly
- Use VPC for network isolation
- Enable S3 bucket encryption