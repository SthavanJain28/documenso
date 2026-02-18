import { createGoogleGenerativeAI } from '@ai-sdk/google';

import { env } from '../../utils/env';

export const gemini = createGoogleGenerativeAI({
  apiKey: env('GOOGLE_VERTEX_API_KEY'),
});
