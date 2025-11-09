import { useEffect, useState } from 'react';

interface CountdownTimerProps {
  startTime: number;
  timeWindow: number;
  onTimeout?: () => void;
}

function CountdownTimer({ startTime, timeWindow, onTimeout }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState(timeWindow);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, timeWindow - Math.floor(elapsed / 1000));
      
      setTimeLeft(remaining);
      setProgress((remaining / timeWindow) * 100);

      if (remaining === 0) {
        clearInterval(interval);
        onTimeout?.();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [startTime, timeWindow, onTimeout]);

  const getColorClass = () => {
    if (progress > 50) return 'bg-success-500';
    if (progress > 25) return 'bg-warning-500';
    return 'bg-error-500';
  };

  const getTextColorClass = () => {
    if (progress > 50) return 'text-success-600';
    if (progress > 25) return 'text-warning-600';
    return 'text-error-600';
  };

  return (
    <div className="w-full">
      {/* Progress Bar */}
      <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
        <div
          className={`h-full transition-all duration-100 ease-linear ${getColorClass()}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Time Display */}
      <div className="flex items-center justify-center gap-2">
        <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className={`text-2xl font-bold ${getTextColorClass()}`}>
          {timeLeft}s
        </span>
      </div>
    </div>
  );
}

export default CountdownTimer;
