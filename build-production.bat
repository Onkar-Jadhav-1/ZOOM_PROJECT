@echo off
echo Building Production Version...

echo.
echo Building Frontend...
cd frontend
call npm run build
cd ..

echo.
echo Frontend build complete!
echo Build files are in: frontend/build/

echo.
echo To deploy to AWS:
echo 1. Upload frontend/build/ contents to S3 bucket
echo 2. Deploy backend to EC2 instance
echo 3. Configure CloudFront distribution

pause