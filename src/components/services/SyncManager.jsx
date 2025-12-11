import { base44 } from '@/api/base44Client';

const QUEUE_KEY = 'offline_sync_queue';
const PENDING_DATA_KEY = 'offline_pending_data';

export const SyncManager = {
  isOnline: () => navigator.onLine,

  // Get current queue
  getQueue: () => {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  },

  // Add item to queue
  addToQueue: (operation) => {
    const queue = SyncManager.getQueue();
    const newItem = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      status: 'pending',
      retryCount: 0,
      ...operation, // { type: 'create'|'update', entity: 'ContributionPayment', data: {...} }
    };
    queue.push(newItem);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    
    // Also save a local copy for optimistic UI if needed (though React Query cache usually handles this)
    // We can store a "shadow" database here if we wanted full offline read, 
    // but for now we focus on Write-Offline.
    return newItem;
  },

  // Process the queue
  processQueue: async () => {
    if (!SyncManager.isOnline()) return;

    const queue = SyncManager.getQueue();
    if (queue.length === 0) return;

    const remainingQueue = [];
    const results = [];

    for (const item of queue) {
      try {
        console.log(`Syncing item ${item.id} (${item.entity})...`);
        let result;
        
        // Dynamically call the base44 entity method
        // Note: base44.entities[Entity] might be available.
        const entityService = base44.entities[item.entity];
        
        if (!entityService) {
           throw new Error(`Entity service ${item.entity} not found`);
        }

        // Add sync metadata
        const dataToSync = {
            ...item.data,
            is_offline_capture: true,
            sync_status: 'synced',
            sync_error_message: null
        };

        if (item.type === 'create') {
           result = await entityService.create(dataToSync);
        } else if (item.type === 'update') {
           result = await entityService.update(item.targetId, dataToSync);
        }

        results.push({ id: item.id, status: 'success', result });
      } catch (error) {
        console.error(`Sync failed for item ${item.id}:`, error);
        // If it's a permanent error (e.g. validation), maybe move to "error" list
        // If network error, keep in queue
        // For simplicity, we keep everything that fails in queue but increment retry
        item.retryCount = (item.retryCount || 0) + 1;
        item.lastError = error.message;
        remainingQueue.push(item);
      }
    }

    localStorage.setItem(QUEUE_KEY, JSON.stringify(remainingQueue));
    return { processed: results.length, remaining: remainingQueue.length };
  },

  // Helper to get offline items for a specific entity to merge with UI
  getPendingItems: (entityName) => {
      const queue = SyncManager.getQueue();
      return queue
        .filter(item => item.entity === entityName && item.type === 'create')
        .map(item => ({
            ...item.data,
            id: `temp-${item.id}`, // Temporary ID
            is_offline_capture: true,
            sync_status: 'pending',
            created_date: new Date(item.timestamp).toISOString()
        }));
  }
};

// Auto-start sync listener
if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
        console.log("Online detected. Processing sync queue...");
        SyncManager.processQueue();
    });
}