import { GameService, LeaderboardEntry } from './game.service';
import { WebSocketService } from './websocket.service';

/**
 * Leaderboard Service
 * Handles leaderboard calculation and broadcasting
 */
export class LeaderboardService {
  /**
   * Calculate and broadcast leaderboard update to all players in a game
   */
  static async broadcastLeaderboardUpdate(gameId: string): Promise<void> {
    try {
      // Get top 10 for leaderboard display
      const leaderboard = await GameService.getLeaderboard(gameId, 10);

      // Get all players to send individual rank updates
      const allPlayers = await GameService.getGamePlayers(gameId);

      // Sort all players to calculate ranks
      const sortedPlayers = allPlayers.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.totalResponseTime - b.totalResponseTime;
      });

      // Broadcast to each player with their specific rank
      const broadcastPromises = sortedPlayers.map(async (player, index) => {
        const rank = index + 1;
        await WebSocketService.sendToPlayer(player.playerId, {
          type: 'leaderboard_update',
          leaderboard,
          yourRank: rank,
          yourScore: player.score,
        });
      });

      await Promise.allSettled(broadcastPromises);

      console.log(`Leaderboard update broadcast to ${sortedPlayers.length} players in game ${gameId}`);
    } catch (error) {
      console.error('Error broadcasting leaderboard update:', error);
      throw error;
    }
  }

  /**
   * Get leaderboard with player ranks
   */
  static async getLeaderboardWithRanks(
    gameId: string,
    limit: number = 10
  ): Promise<LeaderboardEntry[]> {
    try {
      return await GameService.getLeaderboard(gameId, limit);
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      throw error;
    }
  }

  /**
   * Get a specific player's rank and surrounding players
   */
  static async getPlayerLeaderboardContext(
    gameId: string,
    playerId: string,
    contextSize: number = 2
  ): Promise<{
    rank: number;
    score: number;
    above: LeaderboardEntry[];
    below: LeaderboardEntry[];
  }> {
    try {
      const allPlayers = await GameService.getGamePlayers(gameId);

      // Sort players
      const sortedPlayers = allPlayers.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.totalResponseTime - b.totalResponseTime;
      });

      // Find player's position
      const playerIndex = sortedPlayers.findIndex((p) => p.playerId === playerId);
      if (playerIndex === -1) {
        throw new Error('Player not found in game');
      }

      const rank = playerIndex + 1;
      const score = sortedPlayers[playerIndex].score;

      // Get context (players above and below)
      const startIndex = Math.max(0, playerIndex - contextSize);
      const endIndex = Math.min(sortedPlayers.length, playerIndex + contextSize + 1);

      const contextPlayers = sortedPlayers.slice(startIndex, endIndex);

      const above: LeaderboardEntry[] = [];
      const below: LeaderboardEntry[] = [];

      contextPlayers.forEach((player, idx) => {
        const contextRank = startIndex + idx + 1;
        const entry: LeaderboardEntry = {
          playerId: player.playerId,
          username: player.username,
          score: player.score,
          rank: contextRank,
          totalResponseTime: player.totalResponseTime,
        };

        if (contextRank < rank) {
          above.push(entry);
        } else if (contextRank > rank) {
          below.push(entry);
        }
      });

      return { rank, score, above, below };
    } catch (error) {
      console.error('Error getting player leaderboard context:', error);
      throw error;
    }
  }

  /**
   * Get player statistics for a game
   */
  static async getPlayerStats(
    gameId: string,
    playerId: string
  ): Promise<{
    rank: number;
    score: number;
    totalResponseTime: number;
    correctAnswers: number;
    totalQuestions: number;
  }> {
    try {
      const rank = await GameService.getPlayerRank(gameId, playerId);
      const players = await GameService.getGamePlayers(gameId);
      const player = players.find((p) => p.playerId === playerId);

      if (!player) {
        throw new Error('Player not found in game');
      }

      // Get player's answers to count correct ones
      const game = await GameService.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      // This would require querying the answers table
      // For now, we'll return basic stats
      return {
        rank,
        score: player.score,
        totalResponseTime: player.totalResponseTime,
        correctAnswers: 0, // Would need to query answers table
        totalQuestions: game.currentQuestionIndex + 1,
      };
    } catch (error) {
      console.error('Error getting player stats:', error);
      throw error;
    }
  }
}
