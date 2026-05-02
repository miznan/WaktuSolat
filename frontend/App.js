import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import PrayerTimesScreen from './src/screens/PrayerTimesScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: true,
          tabBarActiveTintColor: '#2c5aa0',
          tabBarInactiveTintColor: '#999'
        }}
      >
        <Tab.Screen 
          name="PrayerTimes" 
          component={PrayerTimesScreen}
          options={{
            title: 'Prayer Times',
            tabBarLabel: 'Times'
          }}
        />
        <Tab.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{
            title: 'Settings',
            tabBarLabel: 'Settings'
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
