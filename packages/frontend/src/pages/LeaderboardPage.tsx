import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWebSocket } from '../hooks/useWebSocket';
import { usePlayerStore } from '../store/usePlayerStore';
import { useGameStore } from '../store/useGameStore';
import LeaderboardTable from '../components/LeaderboardTable';
import ScoreDisplay from '../components/ScoreDisplay';
import ConnectionStatus from '../components/ConnectionStatus';

function LeaderboardPage() {
  const navigate = useNavigate();
  const player = usePlayerStore(state => state.player);
  const { 
    leaderboard, 
    score, 
    rank,
    setLeaderboard,
    setRank,
  } = useGameStore();
  const { status, onMessage } = useWebSocket();

  useEffect(() => {
    // Redirect if no player
    if (!player) {
      navigate('/register');
      return;
    }

    // Listen for leaderboard updates
    const unsubscribe = onMessage((message) => {
      switch (message.type) {
        case 'leaderboard_update':
          setLeaderboard(message.leaderboard);
          setRank(message.yourRank);
          break;
        case 'game_ended':
          setLeaderboard(message.finalResults.leaderboard);
          // Find player's rank in final results
          const playerEntry = message.finalResults.leaderboard.find(
            entry => entry.playerId === player.playerId
          );
          if (playerEntry) {
            setRank(playerEntry.rank);
          }
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [player, navigate, onMessage, setLeaderboard, setRank]);

  const topTen = leaderboard.slice(0, 10);
  const totalPlayers = leaderboard.length;

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="max-w-4xl mx-auto py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-700 mb-2">
            🏆 Leaderboard
          </h1>
          <p className="text-gray-600">See how you stack up against other players</p>
          <div className="flex justify-center mt-4">
            <ConnectionStatus status={status} />
          </div>
        </div>

        {/* Player Score Display */}
        <div className="mb-8">
          <ScoreDisplay 
            score={score} 
            rank={rank} 
            totalPlayers={totalPlayers}
          />
        </div>

        {/* Leaderboard Table */}
        <LeaderboardTable 
          entries={topTen}
          currentPlayerId={player?.playerId}
        />

        {/* Player Position Notice */}
        {rank > 10 && (
          <div className="mt-6 text-center">
            <div className="inline-block bg-white rounded-lg shadow px-6 py-3">
              <p className="text-gray-600">
                You're ranked <span className="font-bold text-primary-700">#{rank}</span> out of {totalPlayers} players
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate('/lobby')}
            className="btn-primary"
          >
            Play Again
          </button>
          <button
            onClick={() => navigate('/register')}
            className="btn-secondary"
          >
            New Player
          </button>
        </div>
      </div>
    </div>
  );
}

export default LeaderboardPage;
