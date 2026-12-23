import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  type TextInputInstance,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
} from 'react-native-reanimated';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { ObsidianInput } from '../../components/ui/Inputs';
import { ChipButton } from '../../components/ui/Buttons';
import { updateSettings } from '../../db/queries/settings';
import { useAppStore } from '../../store/appStore';
import { FadeSlideIn } from '../../components/ui/Animated';
import * as Haptics from '../../utils/haptics';

const STEPS = ['welcome', 'name', 'currency', 'done'] as const;
type Step = typeof STEPS[number];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { currencies, setSettings, settings } = useAppStore();
  const [step, setStep] = useState<Step>('welcome');
  const [profileName, setProfileName] = useState('');
  const [selectedCurrencyId, setSelectedCurrencyId] = useState(
    currencies.find((c) => c.isDefault)?.id ?? currencies[0]?.id ?? ''
  );
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<TextInputInstance>(null);

  const progress = useSharedValue(0);

  const goNext = useCallback(async () => {
    await Haptics.tapMedium();
    if (step === 'welcome') {
      setStep('name');
      setTimeout(() => nameRef.current?.focus(), 300);
    } else if (step === 'name') {
      if (!profileName.trim()) return;
      setStep('currency');
    } else if (step === 'currency') {
      setStep('done');
    } else {
      // Complete onboarding
      setSaving(true);
      try {
        const updated = await updateSettings({
          profileName: profileName.trim() || 'My Account',
          defaultCurrencyId: selectedCurrencyId,
          firstLaunchCompleted: true,
        });
        setSettings(updated);
        await Haptics.success();
      } finally {
        setSaving(false);
      }
    }
  }, [step, profileName, selectedCurrencyId, setSettings]);

  const stepIndex = STEPS.indexOf(step);
  const isLast = step === 'done';

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.inner, { paddingTop: insets.top + Spacing.xl }]}>
        {/* Progress dots */}
        <View style={styles.progressRow}>
          {STEPS.map((s, i) => (
            <View
              key={s}
              style={[
                styles.dot,
                i <= stepIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Welcome ─────────────────────────────────────────── */}
          {step === 'welcome' && (
            <FadeSlideIn duration={400}>
              <View style={styles.stepContent}>
                <Text style={styles.appName}>DEBIT &{'\n'}CREDIT</Text>
                <Text style={styles.tagline}>
                  Know what they owe.{'\n'}Know what you owe.
                </Text>
                <View style={styles.featureList}>
                  {[
                    ['Track money lent and borrowed', 'arrow-right'],
                    ['Record partial payments', 'arrow-right'],
                    ['Multi-currency ledgers', 'arrow-right'],
                    ['Export PDF statements', 'arrow-right'],
                    ['100% offline — your data stays local', 'arrow-right'],
                  ].map(([label]) => (
                    <View key={label} style={styles.featureRow}>
                      <View style={styles.featureDot} />
                      <Text style={styles.featureText}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </FadeSlideIn>
          )}

          {/* ── Name ─────────────────────────────────────────────── */}
          {step === 'name' && (
            <FadeSlideIn duration={320}>
              <View style={styles.stepContent}>
                <Text style={styles.stepHeading}>What should we{'\n'}call you?</Text>
                <Text style={styles.stepSub}>
                  Your name appears in exported statements and reports.
                </Text>
                <ObsidianInput
                  ref={nameRef}
                  label="YOUR NAME"
                  value={profileName}
                  onChangeText={setProfileName}
                  placeholder="e.g. Zohaib Ahmad"
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={goNext}
                  containerStyle={styles.inputField}
                />
              </View>
            </FadeSlideIn>
          )}

          {/* ── Currency ──────────────────────────────────────────── */}
          {step === 'currency' && (
            <FadeSlideIn duration={320}>
              <View style={styles.stepContent}>
                <Text style={styles.stepHeading}>Default currency?</Text>
                <Text style={styles.stepSub}>
                  This pre-fills new transactions. You can always choose a different currency per entry.
                </Text>
                <View style={styles.currencyGrid}>
                  {currencies.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.currencyCard,
                        selectedCurrencyId === c.id && styles.currencyCardSelected,
                      ]}
                      onPress={() => {
                        setSelectedCurrencyId(c.id);
                        Haptics.tapLight();
                      }}
                      activeOpacity={0.75}
                    >
                      <Text style={[
                        styles.currencyCode,
                        selectedCurrencyId === c.id && styles.currencyCodeSelected,
                      ]}>
                        {c.code}
                      </Text>
                      <Text style={[
                        styles.currencyName,
                        selectedCurrencyId === c.id && styles.currencyNameSelected,
                      ]} numberOfLines={1}>
                        {c.name}
                      </Text>
                      <Text style={styles.currencySymbol}>{c.symbol}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </FadeSlideIn>
          )}

          {/* ── Done ─────────────────────────────────────────────── */}
          {step === 'done' && (
            <FadeSlideIn duration={400}>
              <View style={styles.stepContent}>
                <View style={styles.doneIcon}>
                  <Text style={styles.doneCheck}>✓</Text>
                </View>
                <Text style={styles.stepHeading}>
                  You're all set,{'\n'}{profileName.trim() || 'there'}!
                </Text>
                <Text style={styles.stepSub}>
                  Your ledger is ready. Start by adding someone you've lent money to or borrowed from.
                </Text>
                <View style={styles.summaryBox}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Name</Text>
                    <Text style={styles.summaryValue}>{profileName.trim() || 'My Account'}</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Default currency</Text>
                    <Text style={styles.summaryValue}>
                      {currencies.find((c) => c.id === selectedCurrencyId)?.code ?? 'AED'}
                    </Text>
                  </View>
                </View>
              </View>
            </FadeSlideIn>
          )}
        </ScrollView>

        {/* CTA button */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.base }]}>
          <ObsidianButton
            label={
              step === 'welcome' ? 'Get Started' :
              step === 'name' ? 'Continue' :
              step === 'currency' ? 'Continue' :
              'Open My Ledger'
            }
            onPress={goNext}
            loading={saving}
            disabled={step === 'name' && !profileName.trim()}
          />
          {step !== 'welcome' && step !== 'done' && (
            <TouchableOpacity
              onPress={() => {
                const i = STEPS.indexOf(step);
                setStep(STEPS[Math.max(0, i - 1)]);
              }}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  inner: { flex: 1 },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: Spacing.xl,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { backgroundColor: Colors.textPrimary },
  dotInactive: { backgroundColor: Colors.surfaceHigh },
  content: { paddingHorizontal: Spacing.screen, flexGrow: 1, justifyContent: 'center' },
  stepContent: { gap: Spacing.lg },
  // Welcome
  appName: {
    fontSize: 48,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -1,
    lineHeight: 52,
  },
  tagline: {
    ...Typography.section,
    color: Colors.textMuted,
    lineHeight: 28,
    marginTop: Spacing.sm,
  },
  featureList: { gap: Spacing.md, marginTop: Spacing.sm },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  featureDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: Colors.textSubtle,
  },
  featureText: { ...Typography.body, color: Colors.textSecondary },
  // Step headings
  stepHeading: {
    ...Typography.display,
    color: Colors.textPrimary,
    lineHeight: 40,
  },
  stepSub: {
    ...Typography.body,
    color: Colors.textMuted,
    lineHeight: 24,
  },
  inputField: { marginTop: Spacing.md },
  // Currency grid
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  currencyCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: 4,
  },
  currencyCardSelected: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.textPrimary,
    borderWidth: 1.5,
  },
  currencyCode: {
    ...Typography.section,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  currencyCodeSelected: { color: Colors.textPrimary },
  currencyName: { ...Typography.caption, color: Colors.textMuted },
  currencyNameSelected: { color: Colors.textSecondary },
  currencySymbol: { ...Typography.body, color: Colors.textSubtle, marginTop: 4 },
  // Done step
  doneIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5, borderColor: Colors.borderStrong,
    alignItems: 'center', justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  doneCheck: { fontSize: 32, color: Colors.textPrimary },
  summaryBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginTop: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  summaryDivider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border },
  summaryLabel: { ...Typography.secondary, color: Colors.textMuted },
  summaryValue: { ...Typography.secondary, color: Colors.textPrimary, fontWeight: '600' },
  // Footer
  footer: { paddingHorizontal: Spacing.screen, gap: Spacing.sm },
  backBtn: { alignSelf: 'center', paddingVertical: Spacing.sm },
  backBtnText: { ...Typography.secondary, color: Colors.textMuted },
});
