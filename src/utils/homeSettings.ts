export type HomeItemId = 'explanation' | 'progress' | 'limudiyot' | 'navigation';

export type HomeVisibility = Record<HomeItemId, boolean>;

export const DEFAULT_HOME_VISIBILITY: HomeVisibility = {
  explanation: true,
  progress: true,
  limudiyot: true,
  navigation: true,
};

export const HOME_SETTINGS_COLLECTION = 'settings';
export const HOME_SETTINGS_DOC_ID = 'home';
