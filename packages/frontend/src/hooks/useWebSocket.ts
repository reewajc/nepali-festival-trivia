import { useEffect, useState, useCallback } from 'react';
import { websocketService, ServerMessage, ClientMessage, ConnectionStatus } from '../services/websocket';
import { usePlayerStore } from '../store/usePlayerStore';

export function useWebSocket() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const player = usePlayerStore(state => state.player);

  useEffect(() => {
    const unsubscribe = websocketService.onStatusChange(setStatus);
    return unsubscribe;
  }, []);

  const connect = useCallback(() => {
    if (player) {
      websocketService.connect(player.playerId, player.sessionToken);
    }
  }, [player]);

  const disconnect = useCallback(() => {
    websocketService.disconnect();
  }, []);

  const send = useCallback((message: ClientMessage) => {
    websocketService.send(message);
  }, []);

  const onMessage = useCallback((handler: (message: ServerMessage) => void) => {
    return websocketService.onMessage(handler);
  }, []);

  return {
    status,
    connect,
    disconnect,
    send,
    onMessage,
  };
}
