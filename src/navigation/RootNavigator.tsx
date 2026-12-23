import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Colors } from '../theme';
import type { RootStackParamList } from './types';
import { useAppStore } from '../store/appStore';

import TabNavigator from './TabNavigator';
import OnboardingScreen from '../screens/Onboarding/OnboardingScreen';
import PersonDetailsScreen from '../screens/PersonDetails/PersonDetailsScreen';
import AddTransactionScreen from '../screens/AddTransaction/AddTransactionScreen';
import RecordPaymentScreen from '../screens/RecordPayment/RecordPaymentScreen';
import AddContactScreen from '../screens/AddContact/AddContactScreen';
import EditContactScreen from '../screens/EditContact/EditContactScreen';
import EditTransactionScreen from '../screens/EditTransaction/EditTransactionScreen';
import ArchivedContactsScreen from '../screens/ArchivedContacts/ArchivedContactsScreen';
import SendReminderScreen from '../screens/SendReminder/SendReminderScreen';
import PinSetupScreen from '../screens/PinSetup/PinSetupScreen';
import SettingsScreen from '../screens/Settings/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const ObsidianTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.textPrimary,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.textPrimary,
    border: Colors.border,
    notification: Colors.negative,
  },
};

export default function RootNavigator() {
  const { settings } = useAppStore();
  // Show onboarding only on first launch
  const showOnboarding = settings !== null && !settings.firstLaunchCompleted;

  return (
    <NavigationContainer theme={ObsidianTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: 'slide_from_right',
        }}
      >
        {showOnboarding ? (
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ animation: 'fade' }}
          />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={TabNavigator} />
            <Stack.Screen name="PersonDetails" component={PersonDetailsScreen} />
            <Stack.Screen
              name="AddTransaction"
              component={AddTransactionScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="RecordPayment"
              component={RecordPaymentScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="AddContact"
              component={AddContactScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="EditContact" component={EditContactScreen} />
            <Stack.Screen
              name="EditTransaction"
              component={EditTransactionScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="ArchivedContacts" component={ArchivedContactsScreen} />
            <Stack.Screen
              name="SendReminder"
              component={SendReminderScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="PinSetup" component={PinSetupScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
