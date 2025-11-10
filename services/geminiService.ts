import type { AnalyzeAndFixResponse, Personality, TestResult, IdeaToCodeResponse, VideoSuggestion, Language } from '../types';

/**
 * A helper function to post requests to our backend Netlify function.
 * @param action The specific AI action to perform.
 * @param payload The data required for the action.
 * @returns The server's response.
 */
async function postToAction(action: string, payload: unknown) {
    const response = await fetch('/.netlify/functions/gemini', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, payload }),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(`API request failed: ${error.message || 'Unknown error'}`);
    }
    return response;
}

/**
 * Creates a ReadableStream that parses newline-delimited JSON chunks from a fetch response.
 * This is used to handle streaming responses from the backend for a real-time feel.
 * @param response The fetch response object.
 * @returns A ReadableStream that yields parsed JSON objects.
 */
function createJSONStream(response: Response): ReadableStream {
    if (!response.body) {
        throw new Error("Response body is null");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    return new ReadableStream({
        async pull(controller) {
            const { done, value } = await reader.read();
            if (done) {
                if (buffer) {
                    try {
                        controller.enqueue(JSON.parse(buffer));
                    } catch (e) {
                        console.error('Error parsing final JSON chunk:', e, 'chunk:', buffer);
                        controller.error(e);
                    }
                }
                controller.close();
                return;
            }

            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split('\n');
            buffer = parts.pop() || ''; // Keep the last, potentially incomplete, part

            for (const part of parts) {
                if (part) {
                    try {
                        controller.enqueue(JSON.parse(part));
                    } catch (e) {
                        console.error('Error parsing JSON chunk:', e, 'chunk:', part);
                        // We could decide to skip corrupted chunks or error out
                        // For now, let's log and continue
                    }
                }
            }
        }
    });
}


export async function analyzeAndFixCode(code: string, language: string, personality: Personality): Promise<AnalyzeAndFixResponse> {
    const response = await postToAction('analyzeAndFixCode', { code, language, personality });
    return response.json();
}

export async function explainCodeStream(code: string, language: string, personality: Personality) {
    const response = await postToAction('explainCodeStream', { code, language, personality });
    return createJSONStream(response);
}

export async function generateFlowchart(code: string, language: string): Promise<string> {
    const response = await postToAction('generateFlowchart', { code, language });
    const { flowchart } = await response.json();
    return flowchart;
}

export async function explainConcept(concept: string, language: string, personality: Personality): Promise<string> {
    const response = await postToAction('explainConcept', { concept, language, personality });
    const { explanation } = await response.json();
    return explanation;
}

export async function getMentorAdviceStream(code: string, language: string, personality: Personality) {
    const response = await postToAction('getMentorAdviceStream', { code, language, personality });
    return createJSONStream(response);
}

export async function runUnitTests(code: string, testCode: string, language: string): Promise<TestResult> {
    const response = await postToAction('runUnitTests', { code, testCode, language });
    return response.json();
}

export async function executeCode(code: string, language: string): Promise<string> {
    const response = await postToAction('executeCode', { code, language });
    const { output } = await response.json();
    return output;
}

export async function findEducationalVideos(code: string, language: string, personality: Personality): Promise<VideoSuggestion[]> {
    const response = await postToAction('findEducationalVideos', { code, language, personality });
    return response.json();
}

export async function generateCodeFromIdea(idea: string, language: string): Promise<IdeaToCodeResponse> {
    const response = await postToAction('generateCodeFromIdea', { idea, language });
    return response.json();
}
