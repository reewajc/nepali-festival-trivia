interface LeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  rank: number;
}

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentPlayerId?: string;
}

function LeaderboardTable({ entries, currentPlayerId }: LeaderboardTableProps) {
  const getMedalEmoji = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-4">
        <h2 className="text-2xl font-bold text-white">Top Players</h2>
      </div>
      
      <div className="divide-y divide-gray-200">
        {entries.length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-500">
            No players yet
          </div>
        ) : (
          entries.map((entry) => {
            const isCurrentPlayer = entry.playerId === currentPlayerId;
            const medal = getMedalEmoji(entry.rank);
            
            return (
              <div
                key={entry.playerId}
                className={`px-6 py-4 flex items-center gap-4 transition-colors ${
                  isCurrentPlayer ? 'bg-primary-50' : 'hover:bg-gray-50'
                }`}
              >
                {/* Rank */}
                <div className="flex-shrink-0 w-12 text-center">
                  {medal ? (
                    <span className="text-3xl">{medal}</span>
                  ) : (
                    <span className="text-xl font-bold text-gray-600">
                      #{entry.rank}
                    </span>
                  )}
                </div>

                {/* Username */}
                <div className="flex-1 min-w-0">
                  <p className={`text-lg font-semibold truncate ${
                    isCurrentPlayer ? 'text-primary-700' : 'text-gray-900'
                  }`}>
                    {entry.username}
                    {isCurrentPlayer && (
                      <span className="ml-2 text-sm font-normal text-primary-600">
                        (You)
                      </span>
                    )}
                  </p>
                </div>

                {/* Score */}
                <div className="flex-shrink-0">
                  <div className={`text-2xl font-bold ${
                    isCurrentPlayer ? 'text-primary-700' : 'text-gray-900'
                  }`}>
                    {entry.score.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500 text-right">points</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default LeaderboardTable;
