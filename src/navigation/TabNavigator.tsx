import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import type { TabParamList, RootNavProp } from './types';
import { Colors, Spacing } from '../theme';

import HomeScreen from '../screens/Home/HomeScreen';
import PeopleScreen from '../screens/People/PeopleScreen';
import ActivityScreen from '../screens/Activity/ActivityScreen';
import ReportsScreen from '../screens/Reports/ReportsScreen';

const Tab = createBottomTabNavigator<TabParamList>();

function CenterFAB() {
  const navigation = useNavigation<RootNavProp>();
  return (
    <View style={styles.fabContainer}>
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddTransaction', {})}
        activeOpacity={0.85}
        accessibilityLabel="Add transaction"
        accessibilityRole="button"
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <Feather name="plus" size={24} color={Colors.black} />
      </TouchableOpacity>
    </View>
  );
}

export default function TabNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
        tabBarActiveTintColor: Colors.textPrimary,
        tabBarInactiveTintColor: Colors.textSubtle,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
          marginTop: 2,
        },
        tabBarShowLabel: true,
        // Minimum 44pt touch targets via tabBarItemStyle
        tabBarItemStyle: { minHeight: 44 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={20} color={color} />
          ),
          tabBarLabel: 'Home',
          tabBarAccessibilityLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="People"
        component={PeopleScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="users" size={20} color={color} />
          ),
          tabBarLabel: 'People',
          tabBarAccessibilityLabel: 'People',
        }}
      />
      <Tab.Screen
        name="AddEntry"
        component={HomeScreen}
        options={{
          tabBarButton: () => <CenterFAB />,
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Activity"
        component={ActivityScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="list" size={20} color={color} />
          ),
          tabBarLabel: 'Activity',
          tabBarAccessibilityLabel: 'Activity',
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="bar-chart-2" size={20} color={color} />
          ),
          tabBarLabel: 'Reports',
          tabBarAccessibilityLabel: 'Reports',
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
});
