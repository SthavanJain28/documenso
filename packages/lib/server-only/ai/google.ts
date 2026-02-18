import { createGoogleGenerativeAI } from '@ai-sdk/google';

import { env } from '../../utils/env';

export const vertex = createGoogleGenerativeAI({
  apiKey: env('GOOGLE_VERTEX_API_KEY'),
});
