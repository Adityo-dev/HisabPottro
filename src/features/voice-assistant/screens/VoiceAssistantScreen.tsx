import {
  Check,
  History,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppInput,
  AppScreen,
  AppSectionHeader,
  AppText,
  EmptyState,
  ListItem,
} from '@/components';
import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useVoiceHistoryStore } from '@/lib/stores/voiceHistory.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import type { VoiceResolutionResult } from '../types/voice.types';
import {
  commitVoiceExpenseAction,
  getVoicePresetCommands,
  processBanglaVoiceCommand,
} from '../utils/voiceCommandEngine';

type ListeningPhase = 'idle' | 'listening' | 'processing';

export function VoiceAssistantScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const presetCommands = getVoicePresetCommands(locale);

  const historyItems = useVoiceHistoryStore((s) => s.items);
  const addHistoryItem = useVoiceHistoryStore((s) => s.addHistoryItem);
  const markActionExecuted = useVoiceHistoryStore((s) => s.markActionExecuted);
  const clearHistory = useVoiceHistoryStore((s) => s.clearHistory);

  const [phase, setPhase] = useState<ListeningPhase>('idle');
  const [commandInput, setCommandInput] = useState('');
  const [activeResult, setActiveResult] =
    useState<VoiceResolutionResult | null>(null);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [confirmPending, setConfirmPending] = useState(false);

  const listenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ttsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pulseScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (phase !== 'listening') {
      Animated.timing(pulseScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.12,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(pulseScale, {
          toValue: 1.02,
          duration: 420,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [phase, pulseScale]);

  useEffect(() => {
    return () => {
      if (listenTimeoutRef.current) clearTimeout(listenTimeoutRef.current);
      if (ttsTimeoutRef.current) clearTimeout(ttsTimeoutRef.current);
      if (
        typeof globalThis !== 'undefined' &&
        'speechSynthesis' in globalThis &&
        typeof globalThis.speechSynthesis?.cancel === 'function'
      ) {
        globalThis.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = () => {
    if (ttsTimeoutRef.current) {
      clearTimeout(ttsTimeoutRef.current);
      ttsTimeoutRef.current = null;
    }
    if (
      typeof globalThis !== 'undefined' &&
      'speechSynthesis' in globalThis &&
      typeof globalThis.speechSynthesis?.cancel === 'function'
    ) {
      globalThis.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const runCommand = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    stopSpeech();
    setPhase('processing');
    try {
      const result = await processBanglaVoiceCommand(trimmed, shopId);
      setActiveResult(result);
      const createdId = addHistoryItem({
        commandText: trimmed,
        recognizedText: result.recognizedText,
        replyText: result.replyText,
        intent: result.intent,
        actionExecuted: false,
      });
      setActiveHistoryId(createdId);
    } catch {
      showToast(
        bi(
          'ভয়েস কমান্ড প্রক্রিয়া করতে সমস্যা হয়েছে',
          'Could not process voice command'
        ),
        'error'
      );
    } finally {
      setPhase('idle');
    }
  };

  const handleMicToggle = () => {
    if (phase === 'listening') {
      if (listenTimeoutRef.current) {
        clearTimeout(listenTimeoutRef.current);
        listenTimeoutRef.current = null;
      }
      setPhase('idle');
      return;
    }
    if (phase === 'processing') return;

    stopSpeech();
    setPhase('listening');
    const sample =
      presetCommands[historyItems.length % presetCommands.length] ??
      presetCommands[0]!;

    listenTimeoutRef.current = setTimeout(() => {
      listenTimeoutRef.current = null;
      setCommandInput(sample.commandText);
      void runCommand(sample.commandText);
    }, 1100);
  };

  const handleSpeakToggle = () => {
    if (!activeResult) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }

    setIsSpeaking(true);
    try {
      if (
        typeof globalThis !== 'undefined' &&
        'speechSynthesis' in globalThis &&
        typeof SpeechSynthesisUtterance !== 'undefined'
      ) {
        const utterance = new SpeechSynthesisUtterance(activeResult.replyText);
        utterance.lang = locale === 'en' ? 'en-US' : 'bn-BD';
        utterance.rate = 0.95;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        globalThis.speechSynthesis.speak(utterance);
        ttsTimeoutRef.current = setTimeout(() => setIsSpeaking(false), 6000);
        return;
      }
    } catch {
      // Fallback to timer playback indicator on native or restricted browser environments
    }

    ttsTimeoutRef.current = setTimeout(() => {
      setIsSpeaking(false);
    }, 2800);
  };

  const handleConfirmPendingAction = async () => {
    if (!activeResult?.pendingAction) return;
    setConfirmPending(true);
    try {
      const action = activeResult.pendingAction;
      await commitVoiceExpenseAction(
        shopId,
        userId,
        action.title,
        action.amountPaisa
      );
      if (activeHistoryId) {
        markActionExecuted(activeHistoryId);
      }
      setActiveResult({
        ...activeResult,
        replyText: bi(
          `${action.summaryText} সফলভাবে খরচের খাতায় সংরক্ষণ করা হয়েছে।`,
          `${action.summaryText} has been saved to Expenses.`
        ),
        pendingAction: null,
      });
      void queryClient.invalidateQueries({ queryKey: ['expenses', shopId] });
      void queryClient.invalidateQueries({ queryKey: ['cashbook', shopId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', shopId] });
      showToast(
        bi(
          'ভয়েস কমান্ড অনুযায়ী খরচ সংরক্ষিত হয়েছে',
          'Expense saved from voice command'
        ),
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi('কাজটি সংরক্ষণ করা যায়নি', 'Could not save action'),
        'error'
      );
    } finally {
      setConfirmPending(false);
    }
  };

  const handleCancelPendingAction = () => {
    if (!activeResult) return;
    setActiveResult({
      ...activeResult,
      replyText: bi('অনুরোধটি বাতিল করা হয়েছে।', 'Action cancelled.'),
      pendingAction: null,
    });
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title={bi('বাংলা ভয়েস অ্যাসিস্ট্যান্ট', 'Voice Assistant')}
          subtitle={bi(
            'কথা বা নমুনা কমান্ডে দ্রুত দোকানের তথ্য জানুন (ডেমো)',
            'Ask or tap preset commands for quick shop insights (Demo)'
          )}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <AppCard padding="lg">
          <View style={styles.micStage}>
            <View style={styles.micTitleWrap}>
              <AppBadge
                label={
                  phase === 'listening'
                    ? bi('শোনা হচ্ছে...', 'Listening...')
                    : phase === 'processing'
                      ? bi('তথ্য খোঁজা হচ্ছে...', 'Processing...')
                      : bi('ভয়েস কমান্ড প্রস্তুত', 'Ready for Voice Command')
                }
                tone={phase === 'listening' ? 'warning' : 'accent'}
              />
              <AppText variant="body" weight="semibold" align="center">
                {phase === 'listening'
                  ? bi(
                      'আপনার বাংলা কথা শোনা হচ্ছে',
                      'Listening to your voice command'
                    )
                  : bi(
                      'মাইক্রোফোনে চাপ দিয়ে জিজ্ঞাসা করুন',
                      'Tap the microphone to ask'
                    )}
              </AppText>
              <AppText variant="caption" color="muted" align="center">
                {bi(
                  'এটি ফ্রন্টএন্ড সিমুলেটেড ভয়েস সহকারী — আপনার দোকানের আসল SQLite তথ্য থেকেই উত্তর দেয়।',
                  'Simulated frontend voice assistant — answers directly from your local SQLite store records.'
                )}
              </AppText>
            </View>

            <View style={styles.micRingArea}>
              <Animated.View
                style={[
                  styles.micHalo,
                  { transform: [{ scale: pulseScale }] },
                  {
                    backgroundColor:
                      phase === 'listening'
                        ? colors.warningSubtle
                        : colors.accentMuted,
                    borderColor:
                      phase === 'listening'
                        ? colors.warning
                        : colors.borderStrong,
                    borderRadius: radius.lg,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    phase === 'listening'
                      ? bi('ভয়েস শোনা বন্ধ করুন', 'Stop listening')
                      : bi('বাংলা ভয়েস কমান্ড শুরু করুন', 'Start voice command')
                  }
                  onPress={handleMicToggle}
                  style={({ pressed }) => [
                    styles.micButton,
                    {
                      backgroundColor:
                        phase === 'listening'
                          ? colors.negative
                          : colors.primaryActionBg,
                      borderRadius: radius.md,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  {phase === 'listening' ? (
                    <MicOff
                      size={30}
                      strokeWidth={1.6}
                      color={colors.primaryActionText}
                    />
                  ) : (
                    <Mic
                      size={30}
                      strokeWidth={1.6}
                      color={colors.primaryActionText}
                    />
                  )}
                </Pressable>
              </Animated.View>
            </View>

            <View style={[styles.manualInputRow, { gap: spacing.xs }]}>
              <View style={{ flex: 1 }}>
                <AppInput
                  placeholder={bi(
                    'যেমন: আজকের বিক্রি কত? বা নাস্তা খরচ ২০০ টাকা লিখ',
                    'e.g. Today sales? or Record snacks expense 200 taka'
                  )}
                  value={commandInput}
                  onChangeText={setCommandInput}
                  returnKeyType="send"
                  onSubmitEditing={() => void runCommand(commandInput)}
                />
              </View>
              <AppIconButton
                accessibilityLabel={bi('কমান্ড পাঠান', 'Send command')}
                variant="accent"
                size={46}
                icon={
                  <Send
                    size={18}
                    strokeWidth={1.5}
                    color={colors.accentText}
                  />
                }
                onPress={() => void runCommand(commandInput)}
              />
            </View>
          </View>
        </AppCard>

        {activeResult ? (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('ভয়েস উত্তর ও ফলাফল', 'Assistant Response')}
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <View>
                  <AppText variant="caption" color="muted">
                    {bi('শনাক্তকৃত বাংলা কথা', 'Recognized Command')}
                  </AppText>
                  <AppText variant="body" weight="medium">
                    “{activeResult.recognizedText}”
                  </AppText>
                </View>

                <AppDivider />

                <View style={{ gap: spacing.xs }}>
                  <View style={styles.replyHeader}>
                    <View style={[styles.replyBadgeRow, { gap: 6 }]}>
                      <Sparkles
                        size={15}
                        strokeWidth={1.5}
                        color={colors.accentText}
                      />
                      <AppText variant="caption" weight="semibold" color="secondary">
                        {bi('সহায়কের উত্তর', 'Assistant Reply')}
                      </AppText>
                    </View>
                    <AppButton
                      label={
                        isSpeaking
                          ? bi('থামুন', 'Stop')
                          : bi('শুনুন', 'Listen')
                      }
                      variant="secondary"
                      size="sm"
                      leftIcon={
                        isSpeaking ? (
                          <VolumeX
                            size={14}
                            strokeWidth={1.5}
                            color={colors.textPrimary}
                          />
                        ) : (
                          <Volume2
                            size={14}
                            strokeWidth={1.5}
                            color={colors.textPrimary}
                          />
                        )
                      }
                      onPress={handleSpeakToggle}
                    />
                  </View>

                  <AppText variant="body">{activeResult.replyText}</AppText>
                </View>

                {activeResult.pendingAction ? (
                  <View
                    style={[
                      styles.confirmBox,
                      {
                        backgroundColor: colors.warningSubtle,
                        borderColor: colors.warning,
                        borderRadius: radius.sm,
                        padding: spacing.md,
                        gap: spacing.sm,
                      },
                    ]}
                  >
                    <AppText variant="secondary" weight="semibold">
                      {bi('নিশ্চিতকরণ প্রয়োজন', 'Confirmation Required')}
                    </AppText>
                    <AppText variant="caption" color="secondary">
                      {activeResult.pendingAction.summaryText}
                    </AppText>
                    <View style={[styles.confirmBtns, { gap: spacing.sm }]}>
                      <AppButton
                        label={t('common.cancel')}
                        variant="secondary"
                        size="sm"
                        leftIcon={
                          <X
                            size={14}
                            strokeWidth={1.5}
                            color={colors.textPrimary}
                          />
                        }
                        onPress={handleCancelPendingAction}
                        style={{ flex: 1 }}
                      />
                      <AppButton
                        label={bi('নিশ্চিত ও সংরক্ষণ করুন', 'Confirm & Save')}
                        size="sm"
                        loading={confirmPending}
                        leftIcon={
                          <Check
                            size={14}
                            strokeWidth={1.5}
                            color={colors.primaryActionText}
                          />
                        }
                        onPress={() => void handleConfirmPendingAction()}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            </AppCard>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi('দ্রুত বাংলা নমুনা কমান্ড', 'Quick Sample Commands')}
            rightSlot={
              <AppText variant="caption" color="muted">
                {bi('এক ক্লিকে পরীক্ষা', 'One-tap try')}
              </AppText>
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.presetRow, { gap: spacing.xs }]}
          >
            {presetCommands.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => {
                  setCommandInput(preset.commandText);
                  void runCommand(preset.commandText);
                }}
                style={({ pressed }) => [
                  styles.presetChip,
                  {
                    backgroundColor: colors.surfaceRaised,
                    borderColor: colors.borderStrong,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <AppText variant="secondary" weight="semibold">
                  {preset.label}
                </AppText>
                <AppText variant="caption" color="muted">
                  {preset.hint}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi('ভয়েস কমান্ড ইতিহাস', 'Command History')}
            actionLabel={
              historyItems.length > 0 ? bi('মুছুন', 'Clear') : undefined
            }
            onActionPress={historyItems.length > 0 ? clearHistory : undefined}
            rightSlot={
              historyItems.length === 0 ? (
                <AppText variant="caption" color="muted" tabular>
                  {bi(`${digits(0)} টি`, `${digits(0)}`)}
                </AppText>
              ) : undefined
            }
          />

          {historyItems.length === 0 ? (
            <EmptyState
              title={bi('ইতিহাস খালি', 'History is empty')}
              description={bi(
                'নতুন ভয়েস প্রশ্ন করলে এখানে সংরক্ষিত থাকবে।',
                'Recent voice queries will be saved here.'
              )}
            />
          ) : (
            <AppCard padding="none">
              {historyItems.map((item, idx) => (
                <React.Fragment key={`${item.id}-${idx}`}>
                  <ListItem
                    title={item.recognizedText}
                    subtitle={`${item.replyText}\n${formatDateTimeBn(
                      item.createdAt,
                      locale
                    )}`}
                    leftIcon={
                      <History
                        size={16}
                        strokeWidth={1.5}
                        color={colors.textSecondary}
                      />
                    }
                    rightContent={
                      item.actionExecuted ? (
                        <AppBadge
                          label={bi('সংরক্ষিত', 'Saved')}
                          tone="positive"
                        />
                      ) : (
                        <AppIconButton
                          accessibilityLabel={bi('আবার চালান', 'Run again')}
                          variant="ghost"
                          size={34}
                          icon={
                            <RotateCcw
                              size={14}
                              strokeWidth={1.5}
                              color={colors.textMuted}
                            />
                          }
                          onPress={() => {
                            setCommandInput(item.commandText);
                            void runCommand(item.commandText);
                          }}
                        />
                      )
                    }
                    onPress={() => {
                      setCommandInput(item.commandText);
                      void runCommand(item.commandText);
                    }}
                  />
                  {idx < historyItems.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              ))}
            </AppCard>
          )}
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  micStage: {
    alignItems: 'center',
    gap: 16,
  },
  micTitleWrap: {
    alignItems: 'center',
    gap: 6,
  },
  micRingArea: {
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micHalo: {
    width: 100,
    height: 100,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    width: '100%',
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  replyBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confirmBox: {
    borderWidth: 1,
  },
  confirmBtns: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  presetRow: {
    flexDirection: 'row',
  },
  presetChip: {
    borderWidth: 1,
    minWidth: 160,
    gap: 2,
  },
});
