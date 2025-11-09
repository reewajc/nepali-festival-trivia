import { config } from '../config/env';

interface RegisterPlayerRequest {
  username: string;
  email?: string;
}

interface RegisterPlayerResponse {
  playerId: string;
  username: string;
  email?: string;
  sessionToken: string;
}

interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
  expiresIn: number;
  userId: string;
  role: string;
}

interface ApiError {
  message: string;
  code?: string;
}

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string = config.apiUrl) {
    this.baseUrl = baseUrl;
  }

  async loginAdmin(data: LoginRequest): Promise<LoginResponse> {
    return this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async registerPlayer(data: RegisterPlayerRequest): Promise<RegisterPlayerResponse> {
    return this.request<RegisterPlayerResponse>('/players/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPlayer(playerId: string): Promise<any> {
    return this.request(`/players/${playerId}`, {
      method: 'GET',
    });
  }

  // Admin game control methods
  async createGame(questionIds: string[], token: string): Promise<any> {
    return this.request('/games', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ questionIds }),
    });
  }

  async startGame(gameId: string, token: string): Promise<any> {
    return this.request(`/games/${gameId}/start`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async pauseGame(gameId: string, token: string): Promise<any> {
    return this.request(`/games/${gameId}/pause`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async resumeGame(gameId: string, token: string): Promise<any> {
    return this.request(`/games/${gameId}/resume`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async endGame(gameId: string, token: string): Promise<any> {
    return this.request(`/games/${gameId}/end`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getGame(gameId: string): Promise<any> {
    return this.request(`/games/${gameId}`, {
      method: 'GET',
    });
  }

  async getGameLeaderboard(gameId: string, limit: number = 10): Promise<any> {
    return this.request(`/games/${gameId}/leaderboard?limit=${limit}`, {
      method: 'GET',
    });
  }

  // Question management methods
  async listQuestions(token: string, filters?: any): Promise<any> {
    const queryParams = filters ? `?${new URLSearchParams(filters).toString()}` : '';
    return this.request(`/questions${queryParams}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getQuestion(questionId: string, token: string): Promise<any> {
    return this.request(`/questions/${questionId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async createQuestion(data: any, token: string): Promise<any> {
    return this.request('/questions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
  }

  async updateQuestion(questionId: string, data: any, token: string): Promise<any> {
    return this.request(`/questions/${questionId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
  }

  async deleteQuestion(questionId: string, token: string): Promise<any> {
    return this.request(`/questions/${questionId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const error: ApiError = await response.json().catch(() => ({
          message: `HTTP error! status: ${response.status}`,
        }));
        throw new Error(error.message || 'An error occurred');
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('An unexpected error occurred');
    }
  }
}

export const apiService = new ApiService();
