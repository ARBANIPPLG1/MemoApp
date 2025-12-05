import { Stack, router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'; // Tambahkan ActivityIndicator
import { AuthProvider, useAuth } from '../hooks/useAuth';

export default function RootLayout() {
  return (
    <AuthProvider>
      <LayoutContent />
    </AuthProvider>
  );
}

// Logika layout yang menggunakan hook untuk redirect
function LayoutContent() {
  const { user, isLoading, isFirstRun } = useAuth(); 

  console.log('Auth State:', { isLoading, isFirstRun, userExists: !!user });

  useEffect(() => {
    if (!isLoading) {
      if (isFirstRun || !user) {
        console.log('[NAV] Navigating to login (/)');
        router.replace('/');
      } else {
        console.log('[NAV] Navigating to camera');
        router.replace('/camera');
      }
    }
  }, [isLoading, isFirstRun, user]);

  // 1. Tampilkan SplashScreen selama proses pengecekan token awal
  if (isLoading) {
    return <SplashScreen />; 
  }

  // 2. Default Stack - semua routes tersedia
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: 'Daftar Akun' }} />
      <Stack.Screen name="camera" options={{ headerShown: false }} /> 
      <Stack.Screen name="review" options={{ headerShown: false }} /> 
      <Stack.Screen name="gallery" options={{ title: 'Galeri Foto', presentation: 'modal' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} /> 
    </Stack>
  );
}

// ---SPLASH SCREEN---
function SplashScreen() {
    return (
        <View style={styles.splashContainer}>
            <ActivityIndicator size="large" color="#0000ff" />
            <Text style={{ marginTop: 10 }}>Memuat Data Pengguna...</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    splashContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
});