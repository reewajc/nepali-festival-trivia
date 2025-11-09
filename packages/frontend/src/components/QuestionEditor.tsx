import { useState, useEffect, FormEvent } from 'react';

interface QuestionOption {
  text: string;
  order: number;
}

interface QuestionData {
  questionId?: string;
  text: string;
  options: { id?: string; text: string; order: number }[];
  correctAnswerIndex: number;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

interface QuestionEditorProps {
  question?: QuestionData | null;
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
}

export default function QuestionEditor({ question, onSave, onCancel }: QuestionEditorProps) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState<QuestionOption[]>([
    { text: '', order: 0 },
    { text: '', order: 1 },
    { text: '', order: 2 },
    { text: '', order: 3 },
  ]);
  const [correctAnswerIndex, setCorrectAnswerIndex] = useState(0);
  const [timeWindow, setTimeWindow] = useState(30);
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (question) {
      setText(question.text);
      setOptions(question.options.map((opt, idx) => ({ text: opt.text, order: idx })));
      setCorrectAnswerIndex(question.correctAnswerIndex);
      setTimeWindow(question.timeWindow);
      setCategory(question.category || '');
      setDifficulty(question.difficulty || 'medium');
    }
  }, [question]);

  const validate = (): boolean => {
    const newErrors: string[] = [];

    if (!text.trim()) {
      newErrors.push('Question text is required');
    }

    const filledOptions = options.filter(opt => opt.text.trim());
    if (filledOptions.length !== 4) {
      newErrors.push('All 4 answer options must be filled');
    }

    if (timeWindow < 5 || timeWindow > 60) {
      newErrors.push('Time window must be between 5 and 60 seconds');
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsLoading(true);
    try {
      await onSave({
        text: text.trim(),
        options: options.map((opt, idx) => ({ text: opt.text.trim(), order: idx })),
        correctAnswerIndex,
        timeWindow,
        category: category.trim() || undefined,
        difficulty,
      });
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Failed to save question']);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index].text = value;
    setOptions(newOptions);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">
        {question ? 'Edit Question' : 'Create New Question'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Question Text */}
        <div>
          <label htmlFor="text" className="block text-sm font-medium text-gray-700 mb-2">
            Question Text *
          </label>
          <textarea
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter your question..."
            disabled={isLoading}
          />
        </div>

        {/* Answer Options */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Answer Options * (Select the correct answer)
          </label>
          <div className="space-y-3">
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correctAnswer"
                  checked={correctAnswerIndex === index}
                  onChange={() => setCorrectAnswerIndex(index)}
                  className="w-5 h-5 text-blue-600"
                  disabled={isLoading}
                />
                <input
                  type="text"
                  value={option.text}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Option ${index + 1}`}
                  disabled={isLoading}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Time Window */}
        <div>
          <label htmlFor="timeWindow" className="block text-sm font-medium text-gray-700 mb-2">
            Time Window (seconds) * (5-60)
          </label>
          <input
            id="timeWindow"
            type="number"
            min="5"
            max="60"
            value={timeWindow}
            onChange={(e) => setTimeWindow(parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
        </div>

        {/* Category and Difficulty */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Category (optional)
            </label>
            <input
              id="category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., Music, Sports"
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="difficulty" className="block text-sm font-medium text-gray-700 mb-2">
              Difficulty
            </label>
            <select
              id="difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        {/* Errors */}
        {errors.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Saving...' : question ? 'Update Question' : 'Create Question'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
