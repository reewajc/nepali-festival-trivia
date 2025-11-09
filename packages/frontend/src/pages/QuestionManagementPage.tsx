import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { useAdminStore } from '../store/useAdminStore';
import QuestionList from '../components/QuestionList';
import QuestionEditor from '../components/QuestionEditor';
import DeleteConfirmModal from '../components/DeleteConfirmModal';

interface Question {
  questionId: string;
  text: string;
  options: { id: string; text: string; order: number }[];
  correctAnswerId: string;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  createdAt: number;
  updatedAt: number;
}

interface QuestionEditData {
  questionId?: string;
  text: string;
  options: { id?: string; text: string; order: number }[];
  correctAnswerIndex: number;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export default function QuestionManagementPage() {
  const navigate = useNavigate();
  const { token, clearAuth } = useAdminStore();
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionEditData | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; questionId: string | null }>({
    isOpen: false,
    questionId: null,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    if (!token) return;
    
    setIsLoading(true);
    setError('');
    try {
      const data = await apiService.listQuestions(token);
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateNew = () => {
    setEditingQuestion(null);
    setShowEditor(true);
  };

  const handleEdit = (question: Question) => {
    const correctAnswerIndex = question.options.findIndex(opt => opt.id === question.correctAnswerId);
    const editData: QuestionEditData = {
      questionId: question.questionId,
      text: question.text,
      options: question.options,
      correctAnswerIndex,
      timeWindow: question.timeWindow,
      category: question.category,
      difficulty: question.difficulty,
    };
    setEditingQuestion(editData);
    setShowEditor(true);
  };

  const handleSave = async (data: any) => {
    if (!token) return;

    try {
      if (editingQuestion && editingQuestion.questionId) {
        await apiService.updateQuestion(editingQuestion.questionId, data, token);
      } else {
        await apiService.createQuestion(data, token);
      }
      
      setShowEditor(false);
      setEditingQuestion(null);
      await loadQuestions();
    } catch (err) {
      throw err;
    }
  };

  const handleCancelEdit = () => {
    setShowEditor(false);
    setEditingQuestion(null);
  };

  const handleDeleteClick = (questionId: string) => {
    setDeleteModal({ isOpen: true, questionId });
  };

  const handleDeleteConfirm = async () => {
    if (!token || !deleteModal.questionId) return;

    try {
      await apiService.deleteQuestion(deleteModal.questionId, token);
      setDeleteModal({ isOpen: false, questionId: null });
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete question');
      setDeleteModal({ isOpen: false, questionId: null });
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/admin/login');
  };

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         q.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = !filterDifficulty || q.difficulty === filterDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Question Management</h1>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {showEditor ? (
          <QuestionEditor
            question={editingQuestion}
            onSave={handleSave}
            onCancel={handleCancelEdit}
          />
        ) : (
          <>
            {/* Toolbar */}
            <div className="bg-white rounded-lg shadow-md p-4 mb-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search questions..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={filterDifficulty}
                  onChange={(e) => setFilterDifficulty(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <button
                  onClick={handleCreateNew}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors whitespace-nowrap"
                >
                  + New Question
                </button>
              </div>
            </div>

            {/* Question List */}
            <QuestionList
              questions={filteredQuestions}
              onEdit={handleEdit}
              onDelete={handleDeleteClick}
              isLoading={isLoading}
            />

            {/* Stats */}
            {!isLoading && (
              <div className="mt-6 text-center text-sm text-gray-600">
                Showing {filteredQuestions.length} of {questions.length} questions
              </div>
            )}
          </>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Question"
        message="Are you sure you want to delete this question? This action cannot be undone."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, questionId: null })}
      />
    </div>
  );
}
