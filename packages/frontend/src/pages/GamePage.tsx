import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWebSocket } from '../hooks/useWebSocket';
import { usePlayerStore } from '../store/usePlayerStore';
import { useGameStore } from '../store/useGameStore';
import QuestionCard from '../components/QuestionCard';
import CountdownTimer from '../components/CountdownTimer';
import AnswerButton from '../components/AnswerButton';
import ConnectionStatus from '../components/ConnectionStatus';
import FeedbackModal from '../components/FeedbackModal';

function GamePage() {
  const navigate = useNavigate();
  const player = usePlayerStore(state => state.player);
  const {
    gameId,
    currentQuestion,
    selectedAnswerId,
    answerSubmitted,
    score,
    lastAnswerCorrect,
    lastPointsEarned,
    setCurrentQuestion,
    setSelectedAnswer,
    setAnswerSubmitted,
    setAnswerFeedback,
    setScore,
  } = useGameStore();
  const { status, send, onMessage } = useWebSocket();
  
  const [showFeedback, setShowFeedback] = useState(false);
  const [correctAnswerText, setCorrectAnswerText] = useState<string | undefined>();

  useEffect(() => {
    // Redirect if no player or game
    if (!player) {
      navigate('/register');
      return;
    }

    // Listen for game messages
    const unsubscribe = onMessage((message) => {
      switch (message.type) {
        case 'question_start':
          setCurrentQuestion({
            questionId: message.question.questionId,
            text: message.question.text,
            options: message.question.options,
            timeWindow: message.timeWindow,
            startTime: message.startTime,
          });
          break;
        case 'question_end':
          // Find correct answer text
          if (currentQuestion) {
            const correctOption = currentQuestion.options.find(opt => opt.id === message.correctAnswerId);
            setCorrectAnswerText(correctOption?.text);
          }
          // Show feedback modal after a brief delay
          setTimeout(() => setShowFeedback(true), 500);
          break;
        case 'answer_received':
          setAnswerFeedback(message.isCorrect, message.pointsEarned);
          setScore(score + message.pointsEarned);
          break;
        case 'game_ended':
          navigate('/leaderboard');
          break;
        case 'game_paused':
          // Handle pause state
          break;
        case 'game_resumed':
          // Handle resume state
          break;
        case 'error':
          console.error('Game error:', message.message);
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [player, navigate, onMessage, setCurrentQuestion, setAnswerFeedback, setScore, score]);

  const handleAnswerSelect = (answerId: string) => {
    if (answerSubmitted || !currentQuestion || !gameId || !player) {
      return;
    }

    setSelectedAnswer(answerId);
  };

  const handleAnswerSubmit = () => {
    if (!selectedAnswerId || !currentQuestion || !gameId || !player || answerSubmitted) {
      return;
    }

    send({
      type: 'submit_answer',
      gameId,
      questionId: currentQuestion.questionId,
      answerId: selectedAnswerId,
      timestamp: Date.now(),
    });

    setAnswerSubmitted(true);
  };

  const handleTimeout = () => {
    if (!answerSubmitted) {
      setAnswerSubmitted(true);
    }
  };

  const handleCloseFeedback = () => {
    setShowFeedback(false);
    setCorrectAnswerText(undefined);
  };

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 to-primary-100">
        <div className="card max-w-md w-full text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-100 rounded-full mb-4">
            <svg className="w-10 h-10 text-primary-600 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Waiting for next question...
          </h2>
          <ConnectionStatus status={status} />
        </div>
      </div>
    );
  }

  const sortedOptions = [...currentQuestion.options].sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium text-gray-700">
              Score: <span className="text-2xl font-bold text-primary-700">{score}</span>
            </div>
          </div>
          <ConnectionStatus status={status} />
        </div>

        {/* Question Card */}
        <div className="mb-6">
          <QuestionCard questionText={currentQuestion.text} />
        </div>

        {/* Timer */}
        <div className="mb-8">
          <CountdownTimer
            startTime={currentQuestion.startTime}
            timeWindow={currentQuestion.timeWindow}
            onTimeout={handleTimeout}
          />
        </div>

        {/* Answer Options */}
        <div className="space-y-3 mb-6">
          {sortedOptions.map((option) => (
            <AnswerButton
              key={option.id}
              text={option.text}
              order={option.order}
              isSelected={selectedAnswerId === option.id}
              isDisabled={answerSubmitted}
              onClick={() => handleAnswerSelect(option.id)}
            />
          ))}
        </div>

        {/* Submit Button */}
        {selectedAnswerId && !answerSubmitted && (
          <button
            onClick={handleAnswerSubmit}
            className="btn-primary w-full text-lg"
          >
            Submit Answer
          </button>
        )}

        {/* Submitted State */}
        {answerSubmitted && (
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-success-100 text-success-700 px-6 py-3 rounded-lg font-medium">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Answer Submitted
            </div>
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={showFeedback}
        isCorrect={lastAnswerCorrect ?? false}
        pointsEarned={lastPointsEarned}
        correctAnswerText={correctAnswerText}
        onClose={handleCloseFeedback}
      />
    </div>
  );
}

export default GamePage;
