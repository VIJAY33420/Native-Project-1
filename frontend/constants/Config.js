import { Platform } from 'react-native';
import Constants from 'expo-constants';

const resolveDefaultApiHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }

  // If running in Expo Go / Dev Client on physical device, infer LAN IP from hostUri/debuggerHost
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5001`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5001';
  }

  return 'http://127.0.0.1:5001';
};

export const BASE_URL = resolveDefaultApiHost();
export const API_URL = `${BASE_URL}/api`;

export const CATEGORIES = [
  { name: 'Music', icon: 'musical-notes-outline' },
  { name: 'Concerts', icon: 'mic-outline' },
  { name: 'Workshops', icon: 'compass-outline' },
  { name: 'Sports', icon: 'trophy-outline' },
  { name: 'Festivals', icon: 'sparkles-outline' },
  { name: 'Networking', icon: 'wine-outline' },
  { name: 'Technology', icon: 'hardware-chip-outline' },
  { name: 'Art & Culture', icon: 'color-palette-outline' },
];

export const CITIES = ['All', 'Mumbai', 'New Delhi', 'Bengaluru', 'Jaipur', 'Pune', 'Hyderabad'];

export const EVENT_TYPES = ['All', 'In-Person', 'VIP Gala', 'Private Club', 'Virtual'];

export const resolveMediaUrl = (url) => {
  if (!url) {
    return 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80';
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
};
