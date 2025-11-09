import { useEffect, useState } from 'react';

interface FeedbackModalProps {
  isOpen: boolean;
  isCorrect: boolean;
  pointsEarned: number;
  correctAnswerText?: string;
  onClose: () => void;
}

function FeedbackModal({ isOpen, isCorrect, pointsEarned, correctAnswerText, onClose }: FeedbackModalProps) {
  const [showPoints, setShowPoints] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Delay points animation slightly
      const timer = setTimeout(() => setShowPoints(true), 300);
      return () => clearTimeout(timer);
    } else {
      setShowPoints(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 animate-fadeIn">
      <div className="card max-w-md w-full animate-scaleIn">
        {/* Result Icon */}
        <div className="text-center mb-6">
          {isCorrect ? (
            <div className="inline-flex items-center justify-center w-24 h-24 bg-success-100 rounded-full mb-4">
              <svg className="w-16 h-16 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          ) : (
            <div className="inline-flex items-center justify-center w-24 h-24 bg-error-100 rounded-full mb-4">
              <svg className="w-16 h-16 text-error-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          )}
          
          <h2 className={`text-3xl font-bold mb-2 ${isCorrect ? 'text-success-700' : 'text-error-700'}`}>
            {isCorrect ? 'Correct!' : 'Incorrect'}
          </h2>
        </div>

        {/* Correct Answer */}
        {!isCorrect && correctAnswerText && (
          <div className="bg-primary-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-1">Correct answer:</p>
            <p className="text-lg font-semibold text-primary-700">{correctAnswerText}</p>
          </div>
        )}

        {/* Points Earned */}
        <div className="text-center mb-6">
          <p className="text-gray-600 mb-2">Points Earned</p>
          <div className={`text-5xl font-bold transition-all duration-500 ${showPoints ? 'scale-100 opacity-100' : 'scale-50 opacity-0'} ${isCorrect ? 'text-success-600' : 'text-gray-400'}`}>
            +{pointsEarned}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="btn-primary w-full"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

export default FeedbackModal;
