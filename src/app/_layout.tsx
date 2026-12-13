import {
  Baloo2_500Medium,
  Baloo2_600SemiBold,
  Baloo2_700Bold,
  Baloo2_800ExtraBold,
} from '@expo-google-fonts/baloo-2';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../context/AppContext';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    [FONTS.medium]: Baloo2_500Medium,
    [FONTS.semiBold]: Baloo2_600SemiBold,
    [FONTS.bold]: Baloo2_700Bold,
    [FONTS.extraBold]: Baloo2_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: UI.bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="shop" />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
