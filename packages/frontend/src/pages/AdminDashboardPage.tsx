import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { useAdminStore } from '../store/useAdminStore';
import GameControls from '../components/GameControls';

interface Game {
  gameId: string;
  status: 'pending' | 'active' | 'paused' | 'completed';
  questionIds: string[];
  currentQuestionIndex: number;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { token, clearAuth } = useAdminStore();
  
  // In a real implementation, currentGame would be loaded from API or WebSocket
  const [currentGame, setCurrentGame] = useState<Game | null>(null);
  const [playerCount] = useState(0);
  const [error] = useState('');

  const handleLogout = () => {
    clearAuth();
    navigate('/admin/login');
  };

  const handleStartGame = async () => {
    if (!token || !currentGame) return;
    
    try {
      await apiService.startGame(currentGame.gameId, token);
      setCurrentGame({ ...currentGame, status: 'active' });
    } catch (err) {
      throw err;
    }
  };

  const handlePauseGame = async () => {
    if (!token || !currentGame) return;
    
    try {
      await apiService.pauseGame(currentGame.gameId, token);
      setCurrentGame({ ...currentGame, status: 'paused' });
    } catch (err) {
      throw err;
    }
  };

  const handleResumeGame = async () => {
    if (!token || !currentGame) return;
    
    try {
      await apiService.resumeGame(currentGame.gameId, token);
      setCurrentGame({ ...currentGame, status: 'active' });
    } catch (err) {
      throw err;
    }
  };

  const handleEndGame = async () => {
    if (!token || !currentGame) return;
    
    try {
      await apiService.endGame(currentGame.gameId, token);
      setCurrentGame({ ...currentGame, status: 'completed' });
    } catch (err) {
      throw err;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <button
              onClick={handleLogout}
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Game Controls */}
          <div className="lg:col-span-1">
            <GameControls
              gameId={currentGame?.gameId || null}
              gameStatus={currentGame?.status || null}
              onStart={handleStartGame}
              onPause={handlePauseGame}
              onResume={handleResumeGame}
              onEnd={handleEndGame}
            />

            {/* Player Count */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Connected Players</h3>
              <div className="text-4xl font-bold text-blue-600">{playerCount}</div>
              <p className="text-sm text-gray-600 mt-1">Active connections</p>
            </div>
          </div>

          {/* Game Session Info */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Game Session</h2>
              
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {!currentGame ? (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <p className="text-gray-600 mb-4">No active game session</p>
                  <button
                    onClick={() => navigate('/admin/questions')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                  >
                    Create New Game
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600 mb-1">Total Questions</div>
                      <div className="text-2xl font-bold text-gray-900">{currentGame.questionIds.length}</div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600 mb-1">Current Question</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {currentGame.currentQuestionIndex + 1} / {currentGame.questionIds.length}
                      </div>
                    </div>
                  </div>

                  {currentGame.startedAt && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600 mb-1">Started At</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {new Date(currentGame.startedAt).toLocaleString()}
                      </div>
                    </div>
                  )}

                  {currentGame.endedAt && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600 mb-1">Ended At</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {new Date(currentGame.endedAt).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => navigate('/admin/questions')}
                  className="bg-white border-2 border-gray-300 hover:border-blue-500 text-gray-700 hover:text-blue-600 font-semibold py-3 px-4 rounded-lg transition-colors"
                >
                  Manage Questions
                </button>
                <button
                  onClick={() => navigate('/admin/monitor')}
                  className="bg-white border-2 border-gray-300 hover:border-blue-500 text-gray-700 hover:text-blue-600 font-semibold py-3 px-4 rounded-lg transition-colors"
                  disabled={!currentGame || currentGame.status === 'completed'}
                >
                  Live Monitor
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
