import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SyncManager } from '@/components/services/SyncManager';
import { toast } from "sonner"; // Assuming sonner is available or use standard toast

export function useOfflineMutation({
    entity,
    action = 'create', // 'create' or 'update'
    onSuccess,
    onError,
    queryKeyToInvalidate
}) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (variables) => {
            // Check online status
            if (!SyncManager.isOnline()) {
                // Offline Mode
                const queuedItem = SyncManager.addToQueue({
                    entity,
                    type: action,
                    data: variables,
                    targetId: variables.id // For updates
                });
                
                // Return a mock success response
                return {
                    ...variables,
                    id: queuedItem.id, // temp id
                    is_offline_capture: true,
                    sync_status: 'pending'
                };
            }

            // Online Mode - Try normally
            try {
                // We need to dynamically call the function passed in variables if it's a function, 
                // OR we construct the call here if we want this hook to be generic.
                // However, standard useMutation receives a mutationFn.
                // To keep this generic, we might need the user to pass the actual promise function,
                // BUT if we want to intercept and queue, we need the raw data.
                // So this hook assumes it's handling the specific entity operation itself or we pass data + fn.
                
                // Better approach: User passes the data, we handle the call via SyncManager's logic (which mirrors base44)
                // OR we just use base44 directly here.
                
                const entityService = (await import('@/api/base44Client')).base44.entities[entity];
                if (!entityService) throw new Error("Entity service not found");

                if (action === 'create') {
                    return await entityService.create(variables);
                } else {
                    return await entityService.update(variables.id, variables);
                }
            } catch (error) {
                // If network error, fallback to queue?
                // detecting true network error is tricky, but let's assume if fetch fails it might be.
                console.warn("Online mutation failed, falling back to offline queue if applicable:", error);
                
                // Simple heuristic: always queue if it fails? No, validation errors shouldn't queue.
                // For this prototype, we only queue if explicit offline or if user wants "robust" handling.
                // Let's stick to: If navigator.onLine is true but it fails, we show error. 
                // Only queue if navigator.onLine is false.
                throw error;
            }
        },
        onMutate: async (newItem) => {
            // Optimistic Update Logic
            if (queryKeyToInvalidate) {
                await queryClient.cancelQueries({ queryKey: queryKeyToInvalidate });
                const previousData = queryClient.getQueryData(queryKeyToInvalidate);

                queryClient.setQueryData(queryKeyToInvalidate, (old) => {
                    // Create a temp item
                    const optimisitcItem = {
                        ...newItem,
                        id: `temp-${Date.now()}`,
                        is_offline_capture: true,
                        sync_status: SyncManager.isOnline() ? 'synced' : 'pending',
                        created_date: new Date().toISOString()
                    };
                    return old ? [...old, optimisitcItem] : [optimisitcItem];
                });

                return { previousData };
            }
        },
        onError: (err, newTodo, context) => {
            if (queryKeyToInvalidate) {
                queryClient.setQueryData(queryKeyToInvalidate, context.previousData);
            }
            if (onError) onError(err);
            toast.error("Operation failed");
        },
        onSuccess: (data, variables, context) => {
            if (queryKeyToInvalidate) {
                // If we are offline, we already updated optimistically, but let's ensure we don't refetch immediatey if offline
                // because refetching might fail or return empty.
                // If offline, DO NOT invalidate (which triggers refetch).
                if (SyncManager.isOnline()) {
                     queryClient.invalidateQueries({ queryKey: queryKeyToInvalidate });
                }
            }
            
            if (data.sync_status === 'pending') {
                toast.warning("Saved offline. Will sync when online.");
            } else {
                toast.success("Saved successfully.");
            }
            
            if (onSuccess) onSuccess(data);
        },
    });
}