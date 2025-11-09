interface LiveStatsProps {
  activePlayerCount: number;
  totalPlayers: number;
  currentQuestion?: {
    text: string;
    answeredCount: number;
    correctCount: number;
    averageResponseTime: number;
  };
}

export default function LiveStats({
  activePlayerCount,
  totalPlayers,
  currentQuestion,
}: LiveStatsProps) {
  const answerPercentage = currentQuestion
    ? Math.round((currentQuestion.answeredCount / totalPlayers) * 100)
    : 0;

  const correctPercentage = currentQuestion && currentQuestion.answeredCount > 0
    ? Math.round((currentQuestion.correctCount / currentQuestion.answeredCount) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Player Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Active Players</span>
            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
            </svg>
          </div>
          <div className="text-3xl font-bold text-gray-900">{activePlayerCount}</div>
          <div className="text-xs text-gray-500 mt-1">of {totalPlayers} total</div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Participation</span>
            <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
            </svg>
          </div>
          <div className="text-3xl font-bold text-gray-900">{answerPercentage}%</div>
          <div className="text-xs text-gray-500 mt-1">answered current question</div>
        </div>
      </div>

      {/* Current Question Stats */}
      {currentQuestion && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Question</h3>
          
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-700">{currentQuestion.text}</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {currentQuestion.answeredCount}
              </div>
              <div className="text-xs text-gray-600 mt-1">Answers</div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {correctPercentage}%
              </div>
              <div className="text-xs text-gray-600 mt-1">Correct</div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {currentQuestion.averageResponseTime.toFixed(1)}s
              </div>
              <div className="text-xs text-gray-600 mt-1">Avg Time</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Response Rate</span>
              <span>{answerPercentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${answerPercentage}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Real-time Indicator */}
      <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        <span>Live updates</span>
      </div>
    </div>
  );
}
