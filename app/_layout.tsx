import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { initializeDatabase } from '@/database/initialize';
import { SQLiteProvider } from 'expo-sqlite'; //
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
    <SQLiteProvider databaseName="passageiros.db" onInit={initializeDatabase}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </SQLiteProvider>
    </ThemeProvider>
  );
}
