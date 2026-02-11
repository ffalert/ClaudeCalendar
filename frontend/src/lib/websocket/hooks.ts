'use client';

import { useEffect, useRef, useCallback } from 'react';
import { WebSocketClient } from './client';

let sharedClient: WebSocketClient | null = null;

function getSharedClient(): WebSocketClient {
  if (!sharedClient) {
    sharedClient = new WebSocketClient();
  }
  return sharedClient;
}

export function useWebSocket() {
  const clientRef = useRef<WebSocketClient>(getSharedClient());

  useEffect(() => {
    const client = clientRef.current;
    client.connect();
    return () => {
      // Don't disconnect shared client on unmount
    };
  }, []);

  return clientRef.current;
}

export function useRealtimeEvents(eventType: string, callback: (data: unknown) => void) {
  const ws = useWebSocket();
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const stableCallback = useCallback((data: unknown) => {
    callbackRef.current(data);
  }, []);

  useEffect(() => {
    const unsubscribe = ws.subscribe(eventType, stableCallback);
    return unsubscribe;
  }, [ws, eventType, stableCallback]);
}
