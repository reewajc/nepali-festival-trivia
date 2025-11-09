import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { usePlayerStore } from '../store/usePlayerStore';

function RegistrationPage() {
  const navigate = useNavigate();
  const setPlayer = usePlayerStore(state => state.setPlayer);
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    username?: string;
    email?: string;
  }>({});

  const validateForm = (): boolean => {
    const errors: { username?: string; email?: string } = {};

    // Username validation
    if (!username.trim()) {
      errors.username = 'Username is required';
    } else if (username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    } else if (username.length > 20) {
      errors.username = 'Username must be less than 20 characters';
    } else if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      errors.username = 'Username can only contain letters, numbers, hyphens, and underscores';
    }

    // Email validation (optional)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiService.registerPlayer({
        username: username.trim(),
        email: email.trim() || undefined,
      });

      // Store player data
      setPlayer({
        playerId: response.playerId,
        username: response.username,
        email: response.email,
        sessionToken: response.sessionToken,
      });

      // Navigate to lobby
      navigate('/lobby');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    handleSubmit(new Event('submit') as any);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="card max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-700 mb-2">🎉 Festival Trivia</h1>
          <p className="text-gray-600">Join the game and test your knowledge!</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              Username *
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setValidationErrors(prev => ({ ...prev, username: undefined }));
              }}
              className={`input ${validationErrors.username ? 'border-error-500 focus:ring-error-500' : ''}`}
              placeholder="Enter your username"
              disabled={isLoading}
              autoFocus
            />
            {validationErrors.username && (
              <p className="mt-1 text-sm text-error-600">{validationErrors.username}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email (optional)
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setValidationErrors(prev => ({ ...prev, email: undefined }));
              }}
              className={`input ${validationErrors.email ? 'border-error-500 focus:ring-error-500' : ''}`}
              placeholder="your@email.com"
              disabled={isLoading}
            />
            {validationErrors.email && (
              <p className="mt-1 text-sm text-error-600">{validationErrors.email}</p>
            )}
          </div>

          {error && (
            <div className="bg-error-50 border border-error-200 rounded-lg p-4">
              <p className="text-error-700 text-sm mb-2">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="text-error-600 hover:text-error-700 text-sm font-medium underline"
                disabled={isLoading}
              >
                Try again
              </button>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Registering...
              </span>
            ) : (
              'Join Game'
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>By joining, you agree to participate in the trivia game</p>
        </div>
      </div>
    </div>
  );
}

export default RegistrationPage;
