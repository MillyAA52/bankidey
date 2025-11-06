
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import type { Idea } from './types';
import Header from './components/Header';
import IdeaForm from './components/IdeaForm';
import IdeaList from './components/IdeaList';

// --- Логика модерации контента с помощью Gemini API ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const systemInstruction = `You are a content moderator for a school's idea bank platform. Your task is to determine if a submitted idea (title and description) is appropriate for a school environment.
The content should be rejected if it contains any of the following:
- Profanity or swear words
- Insults, personal attacks, or hate speech
- Bullying or harassment
- Content that is violent, graphic, or sexually explicit
- Promotion of illegal activities or substances
- Spam or irrelevant advertising

Analyze the provided text and respond with a JSON object. The JSON object must have the following structure:
{
  "is_safe": boolean,
  "reason": string
}

- If the content is safe and appropriate, set "is_safe" to true and "reason" to "Content is appropriate.".
- If the content is inappropriate, set "is_safe" to false and provide a brief, user-friendly "reason" explaining why it was rejected in Russian (e.g., "Текст содержит недопустимую лексику.", "Идея содержит личные оскорбления."). Do not repeat the inappropriate content in your reason.`;

interface ModerationResult {
    is_safe: boolean;
    reason: string;
}

const moderateContent = async (title: string, description: string): Promise<ModerationResult> => {
    try {
        const contentToModerate = `Title: ${title}\nDescription: ${description}`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: contentToModerate,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        is_safe: { type: Type.BOOLEAN },
                        reason: { type: Type.STRING }
                    },
                    required: ["is_safe", "reason"]
                }
            }
        });

        const jsonString = response.text.trim();
        return JSON.parse(jsonString) as ModerationResult;
    } catch (error) {
        console.error("Error during content moderation:", error);
        return { is_safe: false, reason: "Не удалось проверить идею. Пожалуйста, попробуйте позже." };
    }
};
// --- Конец логики модерации ---


const App: React.FC = () => {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userIdeaId, setUserIdeaId] = useState<string | null>(null);
  const [likedIdeaIds, setLikedIdeaIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isModerating, setIsModerating] = useState(false);
  const [moderationError, setModerationError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // Инициализация пользователя
      let storedUserId = localStorage.getItem('schoolIdeaBank_userId');
      if (!storedUserId) {
        storedUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem('schoolIdeaBank_userId', storedUserId);
      }
      setUserId(storedUserId);

      // Загрузка данных
      const storedIdeas = localStorage.getItem('schoolIdeaBank_ideas');
      const storedUserIdeaId = localStorage.getItem(`schoolIdeaBank_userIdeaId_${storedUserId}`);
      const storedLikedIdeas = localStorage.getItem(`schoolIdeaBank_likedIdeas_${storedUserId}`);

      if (storedIdeas) {
        setIdeas(JSON.parse(storedIdeas));
      }
      if (storedUserIdeaId) {
        setUserIdeaId(storedUserIdeaId);
      }
      if (storedLikedIdeas) {
        setLikedIdeaIds(new Set(JSON.parse(storedLikedIdeas)));
      }
    } catch (error) {
      console.error("Ошибка при работе с localStorage:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleIdeaSubmit = useCallback(async (title: string, description: string) => {
    if (!userId || userIdeaId) return;

    setIsModerating(true);
    setModerationError(null);

    try {
      const moderationResult = await moderateContent(title, description);

      if (!moderationResult.is_safe) {
        setModerationError(moderationResult.reason);
        return;
      }

      const newIdea: Idea = {
        id: `idea_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        title,
        description,
        authorId: userId,
        likes: 0,
      };

      const updatedIdeas = [...ideas, newIdea];
      setIdeas(updatedIdeas);
      setUserIdeaId(newIdea.id);

      try {
        localStorage.setItem('schoolIdeaBank_ideas', JSON.stringify(updatedIdeas));
        localStorage.setItem(`schoolIdeaBank_userIdeaId_${userId}`, newIdea.id);
      } catch (error) {
        console.error("Ошибка при сохранении идеи:", error);
      }
    } catch (error) {
      console.error("Ошибка при отправке идеи:", error);
      setModerationError("Произошла непредвиденная ошибка. Попробуйте снова.");
    } finally {
      setIsModerating(false);
    }
  }, [userId, userIdeaId, ideas]);

  const handleLike = useCallback((ideaId: string) => {
    if (!userId || likedIdeaIds.has(ideaId)) return;

    const updatedIdeas = ideas.map(idea =>
      idea.id === ideaId ? { ...idea, likes: idea.likes + 1 } : idea
    );
    const updatedLikedIds = new Set(likedIdeaIds).add(ideaId);

    setIdeas(updatedIdeas);
    setLikedIdeaIds(updatedLikedIds);

    try {
      localStorage.setItem('schoolIdeaBank_ideas', JSON.stringify(updatedIdeas));
      localStorage.setItem(`schoolIdeaBank_likedIdeas_${userId}`, JSON.stringify(Array.from(updatedLikedIds)));
    } catch (error) {
      console.error("Ошибка при сохранении лайка:", error);
    }
  }, [userId, likedIdeaIds, ideas]);

  const sortedIdeas = useMemo(() => {
    return [...ideas].sort((a, b) => b.likes - a.likes);
  }, [ideas]);

  const userIdea = useMemo(() => {
    return ideas.find(idea => idea.id === userIdeaId);
  }, [ideas, userIdeaId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-2xl font-semibold text-gray-600">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8 mb-8 transition-all duration-300 hover:shadow-xl">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">
            {userIdea ? 'Ваша идея' : 'Предложите свою идею'}
          </h2>
          {userIdea ? (
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
              <h3 className="text-xl font-semibold text-blue-800">{userIdea.title}</h3>
              <p className="text-gray-700 mt-2">{userIdea.description}</p>
              <p className="text-blue-600 font-medium mt-4">Лайки: {userIdea.likes}</p>
            </div>
          ) : (
            <IdeaForm
              onSubmit={handleIdeaSubmit}
              isModerating={isModerating}
              moderationError={moderationError}
            />
          )}
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">Все идеи</h2>
          <IdeaList
            ideas={sortedIdeas}
            onLike={handleLike}
            likedIdeaIds={likedIdeaIds}
          />
        </section>
      </main>
    </div>
  );
};

export default App;
