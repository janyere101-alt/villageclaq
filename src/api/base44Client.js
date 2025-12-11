import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "69352d20c9837f38d8bb0086", 
  requiresAuth: true // Ensure authentication is required for all operations
});
