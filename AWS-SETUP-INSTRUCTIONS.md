# AWS Setup Instructions

## 🚀 Quick Setup Guide

### 1. AWS Account Setup
- Create AWS account at https://aws.amazon.com
- Set up billing alerts
- Create IAM user with programmatic access

### 2. Install AWS CLI
```bash
# Download from: https://aws.amazon.com/cli/
# After installation, configure:
aws configure
```

### 3. Set AWS Credentials
Replace the placeholder values in `backend/.env`:
```
AWS_ACCESS_KEY_ID=your_actual_access_key
AWS_SECRET_ACCESS_KEY=your_actual_secret_key
AWS_S3_BUCKET=your_bucket_name
```

### 4. Create S3 Bucket
Run the setup script:
```bash
node setup-aws.js
```

### 5. Required AWS Permissions
Your IAM user needs these permissions:
- S3FullAccess (for PDF storage)
- EC2FullAccess (for server deployment)
- CloudFrontFullAccess (for CDN)

## 🖥️ Local Development

### Start Development Servers
```bash
# Windows
start-dev.bat

# Manual start
cd backend && npm run dev
cd frontend && npm start
```

### Test the Application
1. Open http://localhost:3000
2. Register/Login
3. Create or join a meeting
4. Test code editor and PDF generation

## 🌐 Production Deployment

### Option 1: AWS EC2 + S3
1. Launch EC2 instance (Ubuntu 20.04 LTS)
2. Install Node.js, Python, Java
3. Clone repository and install dependencies
4. Set environment variables
5. Use PM2 for process management

### Option 2: AWS Elastic Beanstalk
1. Create Elastic Beanstalk application
2. Upload backend code
3. Configure environment variables
4. Deploy frontend to S3 + CloudFront

## 📋 Checklist Before Deployment

- [ ] AWS credentials configured
- [ ] S3 bucket created and configured
- [ ] Environment variables set
- [ ] Database connection tested
- [ ] All dependencies installed
- [ ] Code compilers available (Node.js, Python, Java)
- [ ] SSL certificate configured for HTTPS

## 🔧 Troubleshooting

### Common Issues:
1. **AWS Credentials Error**: Check `.env` file and AWS CLI configuration
2. **S3 Access Denied**: Verify bucket permissions and IAM policies
3. **Code Execution Failed**: Ensure compilers are installed on server
4. **CORS Issues**: Update backend CORS configuration for production domain

### Support:
- AWS Documentation: https://docs.aws.amazon.com
- MongoDB Atlas: https://docs.atlas.mongodb.com