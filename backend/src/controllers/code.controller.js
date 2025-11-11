import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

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
        
        exec(command, { timeout: 10000 }, (error, stdout, stderr) => {
            // Clean up temp files
            try {
                if (fs.existsSync(path.join(tempDir, filename))) {
                    fs.unlinkSync(path.join(tempDir, filename));
                }
                // Clean up compiled files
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
        
    } catch (error) {
        res.status(500).json({ error: 'Execution failed: ' + error.message });
    }
};

export const savePDF = async (req, res) => {
    try {
        const { username, code, language } = req.body;
        
        // For demo - just return success
        res.json({ 
            message: 'PDF saved successfully (demo mode)',
            timestamp: new Date()
        });
        
    } catch (error) {
        console.error('Error saving PDF:', error);
        res.status(500).json({ error: 'Failed to save PDF' });
    }
};

export const getUserPDFs = async (req, res) => {
    try {
        res.json({ sessions: [] });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch PDFs' });
    }
};