
import React from 'react';
import type { Idea } from '../types';
import HeartIcon from './icons/HeartIcon';

interface IdeaCardProps {
  idea: Idea;
  onLike: (ideaId: string) => void;
  isLiked: boolean;
}

const IdeaCard: React.FC<IdeaCardProps> = ({ idea, onLike, isLiked }) => {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 flex flex-col justify-between h-full transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">{idea.title}</h3>
        <p className="text-gray-600 mb-4 h-24 overflow-y-auto">{idea.description}</p>
      </div>
      <div className="flex justify-between items-center mt-4">
        <div className="flex items-center space-x-2 text-gray-500">
          <HeartIcon className="w-6 h-6 text-red-500"/>
          <span className="font-semibold text-lg text-gray-700">{idea.likes}</span>
        </div>
        <button
          onClick={() => onLike(idea.id)}
          disabled={isLiked}
          className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center space-x-2 transition-colors duration-200 ${
            isLiked
              ? 'bg-red-100 text-red-600 cursor-not-allowed'
              : 'bg-red-50 text-red-500 hover:bg-red-100'
          }`}
          aria-label={isLiked ? 'Вы уже проголосовали' : 'Проголосовать'}
        >
          <HeartIcon className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
          <span>{isLiked ? 'Понравилось' : 'Нравится'}</span>
        </button>
      </div>
    </div>
  );
};

export default IdeaCard;
