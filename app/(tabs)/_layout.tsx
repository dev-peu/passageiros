import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
        <Tabs.Screen
            name="home"
            options={{
              title: 'Passageiros',
              tabBarIcon: ({ color }) => <Ionicons name="people" size={28} color={color} />,
            }}
        />
        <Tabs.Screen
            name="paradas"
            options={{
                title: 'Paradas',
                tabBarIcon: ({ color }) => <Ionicons name="map" size={28} color={color} />,
            }}
        />
        <Tabs.Screen
            name="cadastrar" // Tem que ser igual ao nome do arquivo criado acima
            options={{
                title: 'Cadastros',
                tabBarIcon: ({ color }) => <Ionicons name="list" size={28} color={color} />,
            }}
        />
        <Tabs.Screen
            name="form-passageiro"
            options={{
                href: null, // <--- O PULO DO GATO: Isso esconde o botão da barra
                title: 'Cadastrar Passageiro',
                headerShown: true,
            }}
        />
        <Tabs.Screen
            name="form-parada"
            options={{
                href: null, // <--- Esconde o botão
                title: 'Cadastrar Parada',
                headerShown: true,
            }}
        />
    </Tabs>
  );
}
