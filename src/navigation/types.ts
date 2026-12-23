import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { RouteProp } from '@react-navigation/native';

// ─────────────────────────────────────────────────────────────────────────────
// Root Stack params
// ─────────────────────────────────────────────────────────────────────────────

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  PersonDetails: { contactId: string };
  AddTransaction: { contactId?: string; prefillCurrencyId?: string };
  RecordPayment: {
    contactId: string;
    currencyId: string;
    direction: 'RECEIVED' | 'MADE';
    remainingBalance: number;
  };
  AddContact: { prefillName?: string };
  EditContact: { contactId: string };
  EditTransaction: { transactionId: string };
  ArchivedContacts: undefined;
  SendReminder: { contactId: string };
  PinSetup: undefined;
  Settings: undefined;
  Backup: undefined;
  Statement: { contactId: string; currencyId: string };
};

// ─────────────────────────────────────────────────────────────────────────────
// Bottom Tab params
// ─────────────────────────────────────────────────────────────────────────────

export type TabParamList = {
  Home: undefined;
  People: undefined;
  AddEntry: undefined; // center FAB — navigates to AddTransaction
  Activity: undefined;
  Reports: undefined;
};

// ─────────────────────────────────────────────────────────────────────────────
// Convenience type aliases
// ─────────────────────────────────────────────────────────────────────────────

export type RootNavProp = NativeStackNavigationProp<RootStackParamList>;
export type TabNavProp = BottomTabNavigationProp<TabParamList>;

export type PersonDetailsRouteProp = RouteProp<RootStackParamList, 'PersonDetails'>;
export type AddTransactionRouteProp = RouteProp<RootStackParamList, 'AddTransaction'>;
export type RecordPaymentRouteProp = RouteProp<RootStackParamList, 'RecordPayment'>;
export type AddContactRouteProp = RouteProp<RootStackParamList, 'AddContact'>;
export type EditContactRouteProp = RouteProp<RootStackParamList, 'EditContact'>;
export type StatementRouteProp = RouteProp<RootStackParamList, 'Statement'>;
