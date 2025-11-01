// Simple Ollama HTTP API client (no MCP needed!)
import dotenv from 'dotenv';

dotenv.config();

/**
 * Simple function to call Ollama via HTTP API
 * Ollama runs on http://localhost:11434 by default
 */
export async function callOllama(prompt, model = null) {
  try {
    const ollamaHost = process.env.OLLAMA_HOST || 'localhost';
    const ollamaPort = process.env.OLLAMA_PORT || '11434';
    // Default to qwen2.5:7b if available, otherwise llama3.2
    const modelToUse = model || process.env.OLLAMA_MODEL || 'qwen2.5:7b';
    
    // Try /api/chat first (newer API), fallback to /api/generate
    const endpoints = ['/api/chat', '/api/generate'];
    let lastError = null;
    
    for (const endpoint of endpoints) {
      try {
        const url = `http://${ollamaHost}:${ollamaPort}${endpoint}`;
        console.log(`Calling Ollama at ${url} with model: ${modelToUse}`);
        
        // Build request body based on endpoint
        let requestBody;
        if (endpoint === '/api/chat') {
          requestBody = {
            model: modelToUse,
            messages: [
              {
                role: 'user',
                content: prompt
              }
            ],
            stream: false,
            format: 'json'
          };
        } else {
          requestBody = {
            model: modelToUse,
            prompt: prompt,
            stream: false,
            format: 'json'
          };
        }
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
          lastError = new Error(`Ollama API error (${endpoint}): ${response.status} ${response.statusText}`);
          console.log(`✗ ${endpoint} failed, trying next...`);
          continue;
        }

        const data = await response.json();
        
        // Extract response text based on endpoint format
        let responseText = '';
        if (endpoint === '/api/chat') {
          // /api/chat returns { message: { content: "..." }, ... }
          responseText = data.message?.content || '';
        } else {
          // /api/generate returns { response: "...", done: true, ... }
          responseText = data.response || '';
        }
        
        if (!responseText) {
          lastError = new Error(`No response content from Ollama (${endpoint})`);
          continue;
        }

        // Try to parse JSON from response
        // Handle cases where JSON is wrapped in markdown code blocks
        let jsonText = responseText.trim();
        if (jsonText.startsWith('```json')) {
          jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (jsonText.startsWith('```')) {
          jsonText = jsonText.replace(/```\n?/g, '').replace(/```\n?/g, '');
        }

        try {
          const parsed = JSON.parse(jsonText);
          console.log(`✓ Ollama response parsed successfully from ${endpoint}`);
          return parsed;
        } catch (parseError) {
          // If JSON parsing fails, try to extract JSON from the response
          const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
          }
          lastError = new Error(`Failed to parse JSON response from ${endpoint}: ${parseError.message}. Raw response: ${responseText.substring(0, 200)}`);
          continue;
        }
      } catch (fetchError) {
        lastError = fetchError;
        console.log(`✗ Error with ${endpoint}:`, fetchError.message);
        continue;
      }
    }
    
    // If we get here, both endpoints failed
    throw lastError || new Error('All Ollama endpoints failed');
  } catch (error) {
    console.error('Error calling Ollama:', error);
    
    // Fallback: Return a mock response for development
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Using fallback mock response');
      return {
        text: "I find you fascinating. Would you like to spend some time together?",
        emotion: "interested",
        effect: {
          npc_to_girl: { love: 5 },
          girl_to_npc: { love: 2, lust: 1 }
        }
      };
    }
    
    throw error;
  }
}
