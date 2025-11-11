import React, { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { Button, Box, Typography, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import server from '../environment';

const CodeEditor = ({ socketRef, username }) => {
  const codeTemplates = {
    javascript: '// JavaScript Example\nconsole.log("Hello World!");\n\n// Try some calculations\nconst sum = 5 + 3;\nconsole.log("5 + 3 =", sum);\n\n// Array operations\nconst numbers = [1, 2, 3, 4, 5];\nconsole.log("Numbers:", numbers);\nconsole.log("Sum:", numbers.reduce((a, b) => a + b, 0));',
    python: '# Python Example\nprint("Hello World!")\n\n# Variables and calculations\nname = "Python"\nage = 30\nprint(f"Language: {name}, Age: {age}")\n\n# List operations\nnumbers = [1, 2, 3, 4, 5]\nprint("Numbers:", numbers)\nprint("Sum:", sum(numbers))',
    java: '// Java Example\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello World!");\n        \n        // Variables\n        String language = "Java";\n        int version = 17;\n        System.out.println("Language: " + language + ", Version: " + version);\n        \n        // Array\n        int[] numbers = {1, 2, 3, 4, 5};\n        int sum = 0;\n        for (int num : numbers) {\n            sum += num;\n        }\n        System.out.println("Sum: " + sum);\n    }\n}',
    cpp: '// C++ Example\n#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    cout << "Hello World!" << endl;\n    \n    // Variables\n    string language = "C++";\n    int version = 20;\n    cout << "Language: " << language << ", Version: " << version << endl;\n    \n    // Vector\n    vector<int> numbers = {1, 2, 3, 4, 5};\n    int sum = 0;\n    for (int num : numbers) {\n        sum += num;\n    }\n    cout << "Sum: " << sum << endl;\n    \n    return 0;\n}',
    c: '// C Example\n#include <stdio.h>\n\nint main() {\n    printf("Hello World!\\n");\n    \n    // Variables\n    char language[] = "C";\n    int version = 99;\n    printf("Language: %s, Version: %d\\n", language, version);\n    \n    // Array\n    int numbers[] = {1, 2, 3, 4, 5};\n    int sum = 0;\n    int size = sizeof(numbers) / sizeof(numbers[0]);\n    \n    for (int i = 0; i < size; i++) {\n        sum += numbers[i];\n    }\n    printf("Sum: %d\\n", sum);\n    \n    return 0;\n}'
  };

  const [savedCodes, setSavedCodes] = useState({
    javascript: codeTemplates.javascript,
    python: codeTemplates.python,
    java: codeTemplates.java,
    cpp: codeTemplates.cpp,
    c: codeTemplates.c
  });
  const [code, setCode] = useState(codeTemplates.javascript);
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const editorRef = useRef(null);

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
  };

  const handleCodeChange = (value) => {
    setCode(value);
    // Save code for current language
    setSavedCodes(prev => ({
      ...prev,
      [language]: value
    }));
    if (socketRef.current) {
      socketRef.current.emit('code-change', { code: value, language, username });
    }
  };

  const runCode = async () => {
    setIsRunning(true);
    
    try {
      const response = await axios.post(`${server}/api/v1/code/execute`, {
        code,
        language
      });
      setOutput(response.data.output);
    } catch (error) {
      // Fallback to client-side execution for JavaScript only
      if (language === 'javascript') {
        try {
          const logs = [];
          const originalLog = console.log;
          console.log = (...args) => {
            logs.push(args.join(' '));
            originalLog(...args);
          };
          
          eval(code);
          console.log = originalLog;
          
          setOutput(logs.length > 0 ? logs.join('\n') : 'Code executed successfully (client-side)');
        } catch (evalError) {
          setOutput(`Error: ${evalError.message}`);
        }
      } else {
        setOutput(`Server Error: ${error.response?.data?.error || 'Execution failed'}\n\nMake sure the required compiler is installed:\n- Python: Install Python 3.x\n- Java: Install JDK\n- C/C++: Install GCC or MinGW`);
      }
    }
    
    setIsRunning(false);
  };

  const saveCodeToPDF = async () => {
    try {
      const element = document.getElementById('code-editor-container');
      const canvas = await html2canvas(element);
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF();
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const pdfBlob = pdf.output('blob');
      const formData = new FormData();
      formData.append('pdf', pdfBlob, `code-${Date.now()}.pdf`);
      formData.append('username', username);
      formData.append('code', code);
      formData.append('language', language);
      
      await axios.post(`${server}/api/v1/code/save-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('Code saved as PDF successfully!');
    } catch (error) {
      console.error('Error saving PDF:', error);
      alert('Failed to save PDF');
    }
  };

  return (
    <Box id="code-editor-container" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Language</InputLabel>
          <Select
            value={language}
            label="Language"
            onChange={(e) => {
              const newLang = e.target.value;
              // Save current code before switching
              setSavedCodes(prev => ({
                ...prev,
                [language]: code
              }));
              // Switch to new language and load its saved code
              setLanguage(newLang);
              const savedCode = savedCodes[newLang] || codeTemplates[newLang];
              setCode(savedCode);
            }}
          >
            <MenuItem value="javascript">JavaScript</MenuItem>
            <MenuItem value="python">Python</MenuItem>
            <MenuItem value="java">Java</MenuItem>
            <MenuItem value="cpp">C++</MenuItem>
            <MenuItem value="c">C</MenuItem>
          </Select>
        </FormControl>
        
        <Button
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={runCode}
          disabled={isRunning}
          color="success"
        >
          {isRunning ? 'Running...' : 'Run'}
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<PictureAsPdfIcon />}
          onClick={saveCodeToPDF}
          color="primary"
        >
          Save PDF
        </Button>
        
        <Button
          variant="text"
          onClick={() => {
            const templateCode = codeTemplates[language];
            setCode(templateCode);
            setSavedCodes(prev => ({
              ...prev,
              [language]: templateCode
            }));
          }}
          size="small"
        >
          Reset Code
        </Button>
        
        {output && (
          <Button
            variant="text"
            onClick={() => setOutput('')}
            size="small"
          >
            Clear Output
          </Button>
        )}
      </Box>
      
      <Box sx={{ flex: 1, border: '1px solid #ccc', borderRadius: 1 }}>
        <Editor
          height="300px"
          language={language}
          value={code}
          onChange={handleCodeChange}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            wordWrap: 'on'
          }}
        />
      </Box>
      
      {output && (
        <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
          <Typography variant="h6" gutterBottom>Output:</Typography>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{output}</pre>
        </Box>
      )}
    </Box>
  );
};

export default CodeEditor;