import mongoose from 'mongoose';

const codeSessionSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true
    },
    code: {
        type: String,
        required: true
    },
    language: {
        type: String,
        required: true
    },
    pdfUrl: {
        type: String,
        required: true
    },
    s3Key: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const CodeSession = mongoose.model('CodeSession', codeSessionSchema);

export default CodeSession;