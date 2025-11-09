interface QuestionCardProps {
  questionText: string;
  questionNumber?: number;
  totalQuestions?: number;
}

function QuestionCard({ questionText, questionNumber, totalQuestions }: QuestionCardProps) {
  return (
    <div className="card bg-gradient-to-br from-primary-500 to-primary-700 text-white">
      {questionNumber && totalQuestions && (
        <div className="text-sm font-medium mb-3 opacity-90">
          Question {questionNumber} of {totalQuestions}
        </div>
      )}
      <h2 className="text-2xl md:text-3xl font-bold leading-tight">
        {questionText}
      </h2>
    </div>
  );
}

export default QuestionCard;
