interface AnswerButtonProps {
  text: string;
  order: number;
  isSelected: boolean;
  isDisabled: boolean;
  onClick: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function AnswerButton({ text, order, isSelected, isDisabled, onClick }: AnswerButtonProps) {
  const label = OPTION_LABELS[order] || order.toString();

  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`
        w-full min-h-touch p-4 rounded-lg font-medium text-left
        transition-all duration-200 transform
        flex items-center gap-3
        ${isSelected 
          ? 'bg-primary-600 text-white shadow-lg scale-105' 
          : 'bg-white text-gray-900 hover:bg-primary-50 hover:shadow-md'
        }
        ${isDisabled && !isSelected ? 'opacity-50 cursor-not-allowed' : ''}
        ${!isDisabled && !isSelected ? 'hover:scale-102 active:scale-98' : ''}
        border-2 ${isSelected ? 'border-primary-700' : 'border-gray-200'}
      `}
    >
      {/* Option Label */}
      <div className={`
        flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg
        ${isSelected ? 'bg-white text-primary-600' : 'bg-primary-100 text-primary-700'}
      `}>
        {label}
      </div>

      {/* Answer Text */}
      <span className="flex-1 text-base md:text-lg">
        {text}
      </span>

      {/* Selected Indicator */}
      {isSelected && (
        <svg className="w-6 h-6 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      )}
    </button>
  );
}

export default AnswerButton;
