import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWebSocket } from '../hooks/useWebSocket';
import { usePlayerStore } from '../store/usePlayerStore';
import { useGameStore } from '../store/useGameStore';
import ConnectionStatus from '../components/ConnectionStatus';

function LobbyPage() {
  const navigate = useNavigate();
  const player = usePlayerStore(state => state.player);
  const { playerCount, setPlayerCount, setGameStatus, setGameId } = useGameStore();
  const { status, connect, onMessage } = useWebSocket();

  useEffect(() => {
    // Redirect to registration if no player data
    if (!player) {
      navigate('/register');
      return;
    }

    // Connect to WebSocket
    connect();

    // Listen for game messages
    const unsubscribe = onMessage((message) => {
      switch (message.type) {
        case 'player_joined':
          setPlayerCount(message.playerCount);
          break;
        case 'player_left':
          setPlayerCount(message.playerCount);
          break;
        case 'game_started':
          setGameId(message.gameId);
          setGameStatus('active');
          navigate('/game');
          break;
        case 'error':
          console.error('WebSocket error:', message.message);
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [player, connect, onMessage, navigate, setPlayerCount, setGameStatus, setGameId]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="card max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary-700 mb-2">Game Lobby</h1>
          <p className="text-gray-600">Welcome, {player?.username}!</p>
        </div>

        {/* Connection Status */}
        <div className="flex justify-center mb-6">
          <ConnectionStatus status={status} />
        </div>

        {/* Waiting Message */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-100 rounded-full mb-4">
            <svg className="w-10 h-10 text-primary-600 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Waiting for game to start...
          </h2>
          <p className="text-gray-600">
            The game will begin once the host starts it
          </p>
        </div>

        {/* Player Count */}
        <div className="bg-primary-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-200 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600">Players Connected</p>
                <p className="text-2xl font-bold text-primary-700">{playerCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Loading Animation */}
        <div className="flex justify-center gap-2">
          <div className="w-3 h-3 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-3 h-3 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-3 h-3 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>

        {/* Info */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Stay on this page until the game begins</p>
        </div>
      </div>
    </div>
  );
}

export default LobbyPage;
