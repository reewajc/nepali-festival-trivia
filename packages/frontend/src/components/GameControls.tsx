import { useState } from 'react';

interface GameControlsProps {
  gameId: string | null;
  gameStatus: 'pending' | 'active' | 'paused' | 'completed' | null;
  onStart: () => Promise<void>;
  onPause: () => Promise<void>;
  onResume: () => Promise<void>;
  onEnd: () => Promise<void>;
}

export default function GameControls({
  gameId,
  gameStatus,
  onStart,
  onPause,
  onResume,
  onEnd,
}: GameControlsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAction = async (action: () => Promise<void>, actionName: string) => {
    setError('');
    setIsLoading(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${actionName}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = () => {
    switch (gameStatus) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getStatusText = () => {
    if (!gameStatus) return 'No Game';
    return gameStatus.charAt(0).toUpperCase() + gameStatus.slice(1);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Game Controls</h2>

      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">Status:</span>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
        {gameId && (
          <div className="text-xs text-gray-500 mt-1">
            Game ID: {gameId.substring(0, 8)}...
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => handleAction(onStart, 'start game')}
          disabled={!gameId || gameStatus !== 'pending' || isLoading}
          className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
          </svg>
          Start
        </button>

        <button
          onClick={() => handleAction(onPause, 'pause game')}
          disabled={!gameId || gameStatus !== 'active' || isLoading}
          className="bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
          </svg>
          Pause
        </button>

        <button
          onClick={() => handleAction(onResume, 'resume game')}
          disabled={!gameId || gameStatus !== 'paused' || isLoading}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
          </svg>
          Resume
        </button>

        <button
          onClick={() => handleAction(onEnd, 'end game')}
          disabled={!gameId || (gameStatus !== 'active' && gameStatus !== 'paused') || isLoading}
          className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
          </svg>
          End
        </button>
      </div>
    </div>
  );
}
