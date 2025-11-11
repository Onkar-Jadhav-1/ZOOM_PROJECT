// AWS S3 Setup Script
// Run this after configuring your AWS credentials

const AWS = require('aws-sdk');

// Configure AWS (make sure your credentials are set)
AWS.config.update({
    region: 'us-east-1'
});

const s3 = new AWS.S3();
const bucketName = 'video-conference-code-pdfs-' + Date.now();

async function createS3Bucket() {
    try {
        // Create bucket
        const bucketParams = {
            Bucket: bucketName,
            CreateBucketConfiguration: {
                LocationConstraint: 'us-east-1'
            }
        };

        await s3.createBucket(bucketParams).promise();
        console.log(`✅ S3 Bucket created: ${bucketName}`);

        // Set bucket policy for public read access to PDFs
        const bucketPolicy = {
            Version: '2012-10-17',
            Statement: [
                {
                    Sid: 'PublicReadGetObject',
                    Effect: 'Allow',
                    Principal: '*',
                    Action: 's3:GetObject',
                    Resource: `arn:aws:s3:::${bucketName}/code-pdfs/*`
                }
            ]
        };

        await s3.putBucketPolicy({
            Bucket: bucketName,
            Policy: JSON.stringify(bucketPolicy)
        }).promise();

        console.log('✅ Bucket policy set for public PDF access');
        console.log(`\n📝 Update your .env file with:`);
        console.log(`AWS_S3_BUCKET=${bucketName}`);

    } catch (error) {
        console.error('❌ Error creating S3 bucket:', error.message);
        console.log('\n💡 Make sure you have:');
        console.log('1. AWS CLI installed and configured');
        console.log('2. Proper AWS credentials set');
        console.log('3. S3 permissions in your AWS account');
    }
}

// Run the setup
createS3Bucket();