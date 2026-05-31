import { useUserProgressContext } from '../context/UserProgressContext';

export const useUserProgress = () => {
  const context = useUserProgressContext();
  
  return {
    completedStoryIds: context.completedStories,
    completedTests: context.completedTests,
    testScores: context.testScores,
    isStoryCompleted: context.isStoryCompleted,
    toggleStoryCompletion: context.toggleStoryCompletion,
    loading: context.loading
  };
};
