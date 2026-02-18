/**
 * Test script to list available Gemini models with your API key
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY not set in environment');
  process.exit(1);
}

const listModels = async () => {
  console.log('🔍 Fetching available Gemini models...\n');
  
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Error fetching models:', response.status, error);
      process.exit(1);
    }

    const data = await response.json();
    
    console.log(`✅ Found ${data.models?.length || 0} models:\n`);
    
    if (data.models) {
      data.models.forEach((model: any) => {
        console.log(`📦 ${model.name}`);
        console.log(`   Display Name: ${model.displayName || 'N/A'}`);
        console.log(`   Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
        console.log(`   Description: ${model.description || 'N/A'}`);
        console.log('');
      });
    } else {
      console.log('No models found in response');
    }

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

listModels();
