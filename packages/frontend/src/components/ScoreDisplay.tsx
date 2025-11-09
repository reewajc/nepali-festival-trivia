interface ScoreDisplayProps {
  score: number;
  rank: number;
  totalPlayers?: number;
}

function ScoreDisplay({ score, rank, totalPlayers }: ScoreDisplayProps) {
  const getRankSuffix = (rank: number) => {
    const j = rank % 10;
    const k = rank % 100;
    if (j === 1 && k !== 11) return 'st';
    if (j === 2 && k !== 12) return 'nd';
    if (j === 3 && k !== 13) return 'rd';
    return 'th';
  };

  return (
    <div className="card bg-gradient-to-br from-primary-500 to-primary-700 text-white">
      <div className="text-center">
        <p className="text-sm font-medium opacity-90 mb-2">Your Performance</p>
        
        <div className="grid grid-cols-2 gap-6">
          {/* Score */}
          <div>
            <div className="text-4xl font-bold mb-1">
              {score.toLocaleString()}
            </div>
            <div className="text-sm opacity-75">Points</div>
          </div>

          {/* Rank */}
          <div>
            <div className="text-4xl font-bold mb-1">
              {rank}
              <sup className="text-xl">{getRankSuffix(rank)}</sup>
            </div>
            <div className="text-sm opacity-75">
              {totalPlayers ? `of ${totalPlayers}` : 'Place'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScoreDisplay;
