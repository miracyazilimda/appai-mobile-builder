import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const API_KEY_NAME = 'google-gemini-api-key';

type DesktopSecureStorage = {
  getApiKey: () => Promise<string | null>;
  setApiKey: (apiKey: string) => Promise<void>;
  deleteApiKey: () => Promise<void>;
};

declare global {
  interface Window {
    appaiSecureStorage?: DesktopSecureStorage;
  }
}

function getDesktopStorage(): DesktopSecureStorage | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  return window.appaiSecureStorage;
}

export async function getApiKey(): Promise<string | null> {
  const desktopStorage = getDesktopStorage();
  if (desktopStorage) return desktopStorage.getApiKey();
  if (Platform.OS === 'web') {
    throw new Error('API anahtarı saklama özelliği bu web sürümünde desteklenmiyor.');
  }
  return SecureStore.getItemAsync(API_KEY_NAME);
}

export async function saveApiKey(apiKey: string): Promise<void> {
  const desktopStorage = getDesktopStorage();
  if (desktopStorage) return desktopStorage.setApiKey(apiKey);
  if (Platform.OS === 'web') {
    throw new Error('API anahtarı saklama özelliği bu web sürümünde desteklenmiyor.');
  }
  await SecureStore.setItemAsync(API_KEY_NAME, apiKey);
}

export async function deleteApiKey(): Promise<void> {
  const desktopStorage = getDesktopStorage();
  if (desktopStorage) return desktopStorage.deleteApiKey();
  if (Platform.OS === 'web') {
    throw new Error('API anahtarı saklama özelliği bu web sürümünde desteklenmiyor.');
  }
  await SecureStore.deleteItemAsync(API_KEY_NAME);
}
