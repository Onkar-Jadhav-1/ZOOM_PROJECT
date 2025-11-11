import express from "express";
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// Test route
app.get('/test', (req, res) => {
    res.json({ message: 'Server working!', time: new Date() });
});

// Mock authentication routes
app.post('/api/v1/users/register', (req, res) => {
    const { name, username, password } = req.body;
    console.log('Register attempt:', { name, username });
    res.status(201).json({ 
        message: 'User registered successfully (demo mode)',
        user: { name, username }
    });
});

app.post('/api/v1/users/login', (req, res) => {
    const { username, password } = req.body;
    console.log('Login attempt:', { username });
    res.json({ 
        message: 'Login successful (demo mode)',
        token: 'demo-token-' + Date.now(),
        user: { username }
    });
});

app.get('/api/v1/users/get_all_activity', (req, res) => {
    res.json({ meetings: [] });
});

app.post('/api/v1/users/add_to_activity', (req, res) => {
    res.json({ message: 'Activity added (demo mode)' });
});

// Code execution route
app.post('/api/v1/code/execute', (req, res) => {
    const { code, language } = req.body;
    console.log(`Executing ${language} code:`, code.substring(0, 50) + '...');
    
    const tempDir = './temp';
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir);
    }
    
    let command = '';
    let filename = '';
    
    try {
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
                
            default:
                return res.json({ output: `${language} execution not supported yet` });
        }
        
        console.log('Executing command:', command);
        
        exec(command, { timeout: 10000 }, (error, stdout, stderr) => {
            // Cleanup
            try {
                if (fs.existsSync(path.join(tempDir, filename))) {
                    fs.unlinkSync(path.join(tempDir, filename));
                }
                if (language === 'java' && fs.existsSync(path.join(tempDir, 'Main.class'))) {
                    fs.unlinkSync(path.join(tempDir, 'Main.class'));
                }
            } catch (e) {}
            
            if (error) {
                console.log('Execution error:', error.message);
                console.log('Stderr:', stderr);
                return res.json({ output: `Error: ${stderr || error.message}` });
            }
            
            console.log('Execution success:', stdout);
            res.json({ output: stdout || 'Code executed successfully' });
        });
        
    } catch (err) {
        console.log('Setup error:', err.message);
        res.json({ output: `Setup Error: ${err.message}` });
    }
});

const PORT = 8000;
app.listen(PORT, () => {
    console.log(`✅ Simple server running on http://localhost:${PORT}`);
    console.log(`✅ Test: http://localhost:${PORT}/test`);
});