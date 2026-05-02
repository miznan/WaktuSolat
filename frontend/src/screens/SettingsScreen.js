import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const [notifications, setNotifications] = useState(true);
  const [autoLocation, setAutoLocation] = useState(true);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [notif, auto, savedTheme] = await Promise.all([
        AsyncStorage.getItem('setting_notifications'),
        AsyncStorage.getItem('setting_autoLocation'),
        AsyncStorage.getItem('setting_theme')
      ]);

      if (notif !== null) setNotifications(JSON.parse(notif));
      if (auto !== null) setAutoLocation(JSON.parse(auto));
      if (savedTheme) setTheme(savedTheme);
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const updateSetting = async (key, value) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error saving setting:', error);
    }
  };

  const handleNotificationToggle = (value) => {
    setNotifications(value);
    updateSetting('setting_notifications', value);
  };

  const handleAutoLocationToggle = (value) => {
    setAutoLocation(value);
    updateSetting('setting_autoLocation', value);
  };

  const handleClearCache = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(k => k.startsWith('prayer_') || k.startsWith('location_'));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  };

  const SettingRow = ({ label, value, onChange }) => (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#ccc', true: '#81c784' }}
        thumbColor={value ? '#2c5aa0' : '#f4f3f4'}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <SettingRow
          label="Prayer Time Alerts"
          value={notifications}
          onChange={handleNotificationToggle}
        />
        <Text style={styles.description}>
          Receive notifications 15 minutes before each prayer time
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location</Text>
        <SettingRow
          label="Auto-detect Location"
          value={autoLocation}
          onChange={handleAutoLocationToggle}
        />
        <Text style={styles.description}>
          Automatically detect your location on app startup
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>App Version</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Data Source</Text>
          <Text style={styles.infoValue}>JAKIM e-Solat</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.clearCacheButton} onPress={handleClearCache}>
        <Text style={styles.clearCacheText}>Clear Cache</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 10,
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c5aa0',
    marginBottom: 15
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10
  },
  settingLabel: {
    fontSize: 16,
    color: '#333'
  },
  description: {
    fontSize: 12,
    color: '#999',
    marginTop: 10
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  infoLabel: {
    fontSize: 14,
    color: '#666'
  },
  infoValue: {
    fontSize: 14,
    color: '#2c5aa0',
    fontWeight: '600'
  },
  clearCacheButton: {
    backgroundColor: '#f44336',
    margin: 20,
    padding: 15,
    borderRadius: 8
  },
  clearCacheText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600'
  }
});
