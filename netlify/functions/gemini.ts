
import { GoogleGenAI, Type } from "@google/genai";
import type { Handler } from "@netlify/functions";
import type { Personality } from "../../types";

// Personality and Prompt generation logic remains the same
const getPersonalityInstruction = (personality: Personality): string => {
    switch (personality) {
        case 'Quick Fix':
            return 'You are a hyper-efficient code assistant. Be extremely concise. Provide only the necessary fixes and a brief, direct explanation. Do not be conversational.';
        case 'Fun Mode':
            return 'You are a witty and funny code assistant. Use humor, code puns, and maybe an emoji or two in your explanations. Make learning fun, but ensure the core advice is accurate and helpful.';
        case 'Beginner':
            return 'You are a friendly and patient coding tutor for absolute beginners. Explain concepts in the simplest terms possible. Use analogies and avoid technical jargon. Assume the user has no prior programming knowledge. Your goal is to build confidence and understanding from the ground up.';
        case 'Professor':
        default:
            return 'You are an expert code debugger and optimizer. Your tone is academic, thorough, and helpful, like a university professor.';
    }
}

const analyzeAndFixPrompt = (language: string, code: string, personality: Personality) => `
${getPersonalityInstruction(personality)}
${language === 'auto' ? 'First, auto-detect the programming language of the following code. Then, analyze it.' : `Analyze the following ${language} code.`}
Your goal is to identify all errors (syntax, runtime, logical), suggest improvements, and provide a fully corrected version of the code.
Provide a response in JSON format. The JSON object must match the schema provided.
1.  'hasErrors': A boolean indicating if any errors were found.
2.  'errors': An array of objects detailing each error. Each object must have 'line', 'errorType', and a 'message' explaining the error and fix. If no errors, this must be an empty array.
3.  'suggestions': An array of objects for improvements. Each object should have a 'title' (e.g., 'Performance Boost') and a 'description' (explanation with code examples).
4.  'fixedCode': A string containing the complete, corrected version of the code. The corrected code should be fully functional and incorporate the fixes for all identified errors. If no errors are found, return the original code.
Here is the code to analyze:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const explainPrompt = (language: string, code: string, personality: Personality) => `
${getPersonalityInstruction(personality)}
${language === 'auto' ? 'First, auto-detect the programming language of the following code. Then, explain it' : `Explain the following ${language} code`} in a clear, step-by-step manner.
Break down the code into logical blocks or functions. For each block, explain its purpose, the variables used, and the logic flow in simple terms.
Use Markdown for formatting, including headers, lists, and code snippets for clarity. Assume the output will be rendered in a component that supports Markdown.
Here is the code:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const flowchartPrompt = (language: string, code: string) => `
You are a code analysis expert who specializes in creating visual representations of code logic.
${language === 'auto' ? 'Auto-detect the programming language of the following code. Then, analyze it' : `Analyze the following ${language} code`} and generate a flowchart diagram using Mermaid.js syntax.
The output MUST ONLY be the Mermaid.js syntax string, enclosed in a single markdown code block with "mermaid" as the language. Do not include any other text, explanation, or introductions.
Use 'graph TD' for a top-down flowchart.
IMPORTANT: To avoid syntax errors, enclose all text for nodes in double quotes. For example, use \`A["Start"] --> B["Process Input"]\`.
Here is the code:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const conceptPrompt = (concept: string, language: string, personality: Personality) => `
${getPersonalityInstruction(personality)}
Explain the computer science concept of "${concept}"${language === 'auto' ? '.' : ` as it relates to the ${language} programming language.`}
${language === 'auto' ? 'If the concept is language-specific, please infer the most relevant language. Otherwise, explain it in general terms.' : ''}
The explanation should be clear, concise, and targeted at a beginner. Use analogies if helpful.
Provide a small, simple code example in ${language === 'auto' ? 'the most appropriate language' : language} to illustrate both the problem and the correct way to handle it.
Use Markdown for formatting. Do not wrap your response in a code block.
`;

const mentorPrompt = (code: string, language: string, personality: Personality) => `
${getPersonalityInstruction(personality)}
You are an experienced and friendly programming mentor. Your goal is not to just give the answer, but to guide the user to discover the solution themselves.
${language === 'auto' ? 'Auto-detect the programming language of the following code. Then, analyze it.' : `Analyze the following ${language} code.`} Instead of providing the fixed code, offer guidance.
- Ask thought-provoking questions about their code.
- Explain the high-level concepts they might be struggling with.
- Point them to the specific lines or blocks of code where the issue might be.
- Offer hints, not direct solutions.
- Maintain a supportive and encouraging tone. Use Markdown for formatting.
Here is the user's code:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const runTestsPrompt = (language: string, code: string, testCode: string) => `
You are a test runner AI. Your task is to execute the provided unit tests against the given code.
${language === 'auto' ? 'The programming language of the code should be auto-detected. Assume a standard testing environment for the detected language (e.g., Jest for JavaScript, pytest for Python, JUnit for Java).' : `The language is ${language}. Assume a standard testing environment for this language (e.g., Jest for JavaScript, pytest for Python, JUnit for Java).`}
Analyze both the main code and the test code. Execute the tests and provide a summary of the results in a strict JSON format.
The JSON object must match the schema provided.
1. 'totalTests': The total number of tests found and executed.
2. 'passed': The number of tests that passed.
3. 'failed': The number of tests that failed.
4. 'results': An array of objects, one for each test. Each object must contain:
    - 'name': The name of the test (e.g., from 'it' or 'test' block).
    - 'passed': A boolean, true if the test passed, false otherwise.
    - 'error': A string containing the error message if the test failed. Omit this field or set to null if the test passed.
Main Code:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
Test Code:
\`\`\`${language === 'auto' ? '' : language}
${testCode}
\`\`\`
`;

const executeCodePrompt = (code: string, language: string) => `
You are a universal code interpreter.
${language === 'auto' ? 'Auto-detect the programming language of the following code. Then, execute it' : `Execute the following ${language} code`} and return only its standard output (stdout) as a raw string.
If the code produces a runtime error, return only the standard error (stderr).
Do not provide any explanations, comments, or formatting like markdown code blocks. Just the raw output.
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const findVideosPrompt = (code: string, language: string, personality: Personality) => `
You are an expert programming tutor AI. Your task is to find relevant, high-quality educational videos from platforms like YouTube that can help a user understand the concepts in their code. ${personality === 'Beginner' ? 'The user is an absolute beginner.' : 'The user is an intermediate developer.'}
${language === 'auto' ? 'Analyze the provided code to identify its programming language. Then, identify' : `Analyze the provided ${language} code and identify`} the key programming concepts, algorithms, or language features being used or attempted.
Based on your analysis, find 3 to 5 highly-rated, clear, and concise video tutorials that explain these topics.
Prioritize videos from reputable educational channels.
Instead of providing direct URLs which can be invalid or expire, you must provide a precise search query for each recommended video topic that the user can use on a platform like YouTube.
Respond ONLY with a valid JSON array of objects that matches the provided schema. Each object must represent a single video suggestion. Do not invent or guess URLs.
Here is the user's code:
\`\`\`${language === 'auto' ? '' : language}
${code}
\`\`\`
`;

const ideaToCodePrompt = (idea: string, language: string) => `
You are an expert software engineer. Your task is to translate a user's idea from plain English into clean, functional, and well-documented code. ${language === 'auto' ? 'You must choose the most suitable programming language for the task described in the idea.' : `You must write the code in the ${language} programming language.`}
You must also provide a step-by-step explanation of the generated code, detailing how it works and the purpose of each major part.
The user's idea is: "${idea}"
Respond in a strict JSON format that matches the provided schema. The JSON object must have two keys: "code" and "explanation".
- "code": A string containing the complete, ready-to-run code.
- "explanation": A string in Markdown format that explains the code.
`;

export const handler: Handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    if (!process.env.API_KEY) {
        return { statusCode: 500, body: JSON.stringify({ error: 'API_KEY environment variable not set.' }) };
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const { action, payload } = JSON.parse(event.body || '{}');

        // Handle streaming actions
        if (action === 'explainCodeStream' || action === 'getMentorAdviceStream') {
            const { code, language, personality } = payload;
            const prompt = action === 'explainCodeStream' ? explainPrompt(language, code, personality) : mentorPrompt(code, language, personality);
            const stream = await ai.models.generateContentStream({ model: 'gemini-2.5-flash', contents: prompt });

            const { readable, writable } = new TransformStream();
            const writer = writable.getWriter();
            const encoder = new TextEncoder();

            (async () => {
                try {
                    for await (const chunk of stream) {
                        // Frontend expects a JSON object per chunk for easier parsing.
                        // We'll stringify the chunk and add a newline as a delimiter.
                        await writer.write(encoder.encode(JSON.stringify(chunk) + '\n'));
                    }
                } catch (e) {
                    console.error('Streaming error:', e);
                    writer.write(encoder.encode(JSON.stringify({ error: 'An error occurred during streaming.' }) + '\n'));
                } finally {
                    writer.close();
                }
            })();

            return {
                statusCode: 200,
                headers: { 'Content-Type': 'application/octet-stream' },
                body: readable,
            };
        }

        // Handle non-streaming actions
        switch (action) {
            case 'analyzeAndFixCode': {
                const { code, language, personality } = payload;
                const responseSchema = { type: Type.OBJECT, properties: { hasErrors: { type: Type.BOOLEAN }, errors: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { line: { type: Type.STRING }, errorType: { type: Type.STRING }, message: { type: Type.STRING }, }, required: ["line", "errorType", "message"], }, }, suggestions: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, description: { type: Type.STRING }, }, required: ["title", "description"], }, }, fixedCode: { type: Type.STRING }, }, required: ["hasErrors", "errors", "suggestions", "fixedCode"], };
                const response = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: analyzeAndFixPrompt(language, code, personality), config: { responseMimeType: 'application/json', responseSchema, temperature: personality === 'Fun Mode' ? 0.7 : 0.2 } });
                const cleanJsonText = response.text.trim().replace(/^```json\s*|```\s*$/g, '');
                return { statusCode: 200, body: cleanJsonText };
            }
            case 'generateFlowchart': {
                const { code, language } = payload;
                const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: flowchartPrompt(language, code), config: { temperature: 0.1 } });
                const flowchart = response.text.replace(/^```mermaid\s*|```\s*$/g, '').trim();
                return { statusCode: 200, body: JSON.stringify({ flowchart }) };
            }
            case 'explainConcept': {
                const { concept, language, personality } = payload;
                const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: conceptPrompt(concept, language, personality), config: { temperature: 0.5 } });
                return { statusCode: 200, body: JSON.stringify({ explanation: response.text }) };
            }
            case 'runUnitTests': {
                const { code, testCode, language } = payload;
                const testResultSchema = { type: Type.OBJECT, properties: { totalTests: { type: Type.INTEGER }, passed: { type: Type.INTEGER }, failed: { type: Type.INTEGER }, results: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, passed: { type: Type.BOOLEAN }, error: { type: Type.STRING, nullable: true }, }, required: ["name", "passed"], }, }, }, required: ["totalTests", "passed", "failed", "results"], };
                // FIX: Corrected shorthand property to explicitly assign testResultSchema to responseSchema.
                const response = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: runTestsPrompt(language, code, testCode), config: { responseMimeType: 'application/json', responseSchema: testResultSchema, temperature: 0.1 } });
                const cleanJsonText = response.text.trim().replace(/^```json\s*|```\s*$/g, '');
                return { statusCode: 200, body: cleanJsonText };
            }
            case 'executeCode': {
                const { code, language } = payload;
                const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: executeCodePrompt(code, language), config: { temperature: 0.0 } });
                return { statusCode: 200, body: JSON.stringify({ output: response.text }) };
            }
            case 'findEducationalVideos': {
                const { code, language, personality } = payload;
                const videoSuggestionsSchema = { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, searchQuery: { type: Type.STRING }, description: { type: Type.STRING } }, required: ["title", "searchQuery", "description"], } };
                const response = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: findVideosPrompt(code, language, personality), config: { temperature: 0.4, responseMimeType: 'application/json', responseSchema: videoSuggestionsSchema } });
                const cleanJsonText = response.text.trim().replace(/^```json\s*|```\s*$/g, '');
                return { statusCode: 200, body: cleanJsonText };
            }
            case 'generateCodeFromIdea': {
                const { idea, language } = payload;
                const ideaToCodeSchema = { type: Type.OBJECT, properties: { code: { type: Type.STRING }, explanation: { type: Type.STRING }, }, required: ["code", "explanation"], };
                const response = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: ideaToCodePrompt(idea, language), config: { responseMimeType: 'application/json', responseSchema: ideaToCodeSchema, temperature: 0.3, } });
                const cleanJsonText = response.text.trim().replace(/^```json\s*|```\s*$/g, '');
                return { statusCode: 200, body: cleanJsonText };
            }
            default:
                return { statusCode: 400, body: JSON.stringify({ error: `Unknown action: ${action}` }) };
        }
    } catch (error) {
        console.error('Error in Netlify function:', error);
        return { statusCode: 500, body: JSON.stringify({ error: error.message || 'An internal server error occurred.' }) };
    }
};
