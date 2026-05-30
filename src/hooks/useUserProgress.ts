import { useUserProgressContext } from '../context/UserProgressContext';

export const useUserProgress = () => {
  const context = useUserProgressContext();
  
  return {
    completedStoryIds: context.completedStories,
    isStoryCompleted: context.isStoryCompleted,
    toggleStoryCompletion: context.toggleStoryCompletion,
    loading: context.loading
  };
};
