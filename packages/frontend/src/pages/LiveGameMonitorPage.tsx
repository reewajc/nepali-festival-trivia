import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '../store/useAdminStore';
import LiveStats from '../components/LiveStats';

interface PlayerInfo {
  playerId: string;
  username: string;
  score: number;
  lastAnswerAt?: number;
  isConnected: boolean;
}

interface QuestionStats {
  questionId: string;
  text: string;
  answeredCount: number;
  correctCount: number;
  averageResponseTime: number;
}

export default function LiveGameMonitorPage() {
  const navigate = useNavigate();
  const { clearAuth } = useAdminStore();
  
  // In a real implementation, these would be populated via WebSocket connections
  const [players] = useState<PlayerInfo[]>([]);
  const [currentQuestion] = useState<QuestionStats | null>(null);
  const [gameStats] = useState({
    totalQuestions: 0,
    currentQuestionIndex: 0,
  });

  const handleLogout = () => {
    clearAuth();
    navigate('/admin/login');
  };

  const handleExportCSV = () => {
    // Create CSV content
    const headers = ['Username', 'Score', 'Status', 'Last Answer'];
    const rows = players.map(p => [
      p.username,
      p.score.toString(),
      p.isConnected ? 'Connected' : 'Disconnected',
      p.lastAnswerAt ? new Date(p.lastAnswerAt).toLocaleString() : 'N/A',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-stats-${new Date().toISOString()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const activePlayerCount = players.filter(p => p.isConnected).length;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Live Game Monitor</h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleExportCSV}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export CSV
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Stats */}
          <div className="lg:col-span-1">
            <LiveStats
              activePlayerCount={activePlayerCount}
              totalPlayers={players.length}
              currentQuestion={currentQuestion || undefined}
            />

            {/* Game Progress */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Game Progress</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Question</span>
                  <span className="font-semibold text-gray-900">
                    {gameStats.currentQuestionIndex + 1} / {gameStats.totalQuestions}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${gameStats.totalQuestions > 0 
                        ? ((gameStats.currentQuestionIndex + 1) / gameStats.totalQuestions) * 100 
                        : 0}%`
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Player List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Active Players</h2>
                <span className="text-sm text-gray-600">
                  {players.length} player{players.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                        Player
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">
                        Score
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">
                        Status
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                        Last Answer
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-8 text-gray-500">
                          No players connected
                        </td>
                      </tr>
                    ) : (
                      players.map((player) => (
                        <tr key={player.playerId} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${player.isConnected ? 'bg-green-500' : 'bg-gray-400'}`} />
                              <span className="font-medium text-gray-900">{player.username}</span>
                            </div>
                          </td>
                          <td className="text-center py-3 px-4">
                            <span className="font-semibold text-blue-600">{player.score}</span>
                          </td>
                          <td className="text-center py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              player.isConnected
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {player.isConnected ? 'Connected' : 'Offline'}
                            </span>
                          </td>
                          <td className="text-right py-3 px-4 text-sm text-gray-600">
                            {player.lastAnswerAt
                              ? new Date(player.lastAnswerAt).toLocaleTimeString()
                              : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Answer Distribution (if current question exists) */}
            {currentQuestion && (
              <div className="bg-white rounded-lg shadow-md p-6 mt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Answer Distribution</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Correct Answers</span>
                        <span className="font-semibold text-green-600">
                          {currentQuestion.correctCount}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all duration-500"
                          style={{
                            width: `${currentQuestion.answeredCount > 0
                              ? (currentQuestion.correctCount / currentQuestion.answeredCount) * 100
                              : 0}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Incorrect Answers</span>
                        <span className="font-semibold text-red-600">
                          {currentQuestion.answeredCount - currentQuestion.correctCount}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-red-500 h-2 rounded-full transition-all duration-500"
                          style={{
                            width: `${currentQuestion.answeredCount > 0
                              ? ((currentQuestion.answeredCount - currentQuestion.correctCount) / currentQuestion.answeredCount) * 100
                              : 0}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
