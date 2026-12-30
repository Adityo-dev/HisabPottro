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
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useVoiceHistoryStore } from '@/lib/stores/voiceHistory.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import type { VoiceResolutionResult } from '../types/voice.types';
import {
  commitVoiceExpenseAction,
  processBanglaVoiceCommand,
  VOICE_PRESET_COMMANDS,
} from '../utils/voiceCommandEngine';

type ListeningPhase = 'idle' | 'listening' | 'processing';

export function VoiceAssistantScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;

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
      showToast('ভয়েস কমান্ড প্রক্রিয়া করতে সমস্যা হয়েছে', 'error');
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
      VOICE_PRESET_COMMANDS[
        historyItems.length % VOICE_PRESET_COMMANDS.length
      ] ?? VOICE_PRESET_COMMANDS[0]!;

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
        utterance.lang = 'bn-BD';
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
        replyText: `${action.summaryText} সফলভাবে খরচের খাতায় সংরক্ষণ করা হয়েছে।`,
        pendingAction: null,
      });
      void queryClient.invalidateQueries({ queryKey: ['expenses', shopId] });
      void queryClient.invalidateQueries({ queryKey: ['cashbook', shopId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', shopId] });
      showToast('ভয়েস কমান্ড অনুযায়ী খরচ সংরক্ষিত হয়েছে', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'কাজটি সংরক্ষণ করা যায়নি',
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
      replyText: 'অনুরোধটি বাতিল করা হয়েছে।',
      pendingAction: null,
    });
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title="বাংলা ভয়েস অ্যাসিস্ট্যান্ট"
          subtitle="কথা বা নমুনা কমান্ডে দ্রুত দোকানের তথ্য জানুন (ডেমো)"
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
                    ? 'শোনা হচ্ছে...'
                    : phase === 'processing'
                      ? 'তথ্য খোঁজা হচ্ছে...'
                      : 'ভয়েস কমান্ড প্রস্তুত'
                }
                tone={phase === 'listening' ? 'warning' : 'accent'}
              />
              <AppText variant="body" weight="semibold" align="center">
                {phase === 'listening'
                  ? 'আপনার বাংলা কথা শোনা হচ্ছে'
                  : 'মাইক্রোফোনে চাপ দিয়ে জিজ্ঞাসা করুন'}
              </AppText>
              <AppText variant="caption" color="muted" align="center">
                এটি ফ্রন্টএন্ড সিমুলেটেড ভয়েস সহকারী — আপনার দোকানের আসল SQLite তথ্য থেকেই উত্তর দেয়।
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
                      ? 'ভয়েস শোনা বন্ধ করুন'
                      : 'বাংলা ভয়েস কমান্ড শুরু করুন'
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
                  placeholder="যেমন: আজকের বিক্রি কত? বা নাস্তা খরচ ২০০ টাকা লিখ"
                  value={commandInput}
                  onChangeText={setCommandInput}
                  returnKeyType="send"
                  onSubmitEditing={() => void runCommand(commandInput)}
                />
              </View>
              <AppIconButton
                accessibilityLabel="কমান্ড পাঠান"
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
            <AppSectionHeader title="ভয়েস উত্তর ও ফলাফল" />
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <View>
                  <AppText variant="caption" color="muted">
                    শনাক্তকৃত বাংলা কথা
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
                        সহায়কের উত্তর
                      </AppText>
                    </View>
                    <AppButton
                      label={isSpeaking ? 'থামুন' : 'শুনুন'}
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
                      নিশ্চিতকরণ প্রয়োজন
                    </AppText>
                    <AppText variant="caption" color="secondary">
                      {activeResult.pendingAction.summaryText}
                    </AppText>
                    <View style={[styles.confirmBtns, { gap: spacing.sm }]}>
                      <AppButton
                        label="বাতিল"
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
                        label="নিশ্চিত ও সংরক্ষণ করুন"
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
            title="দ্রুত বাংলা নমুনা কমান্ড"
            rightSlot={
              <AppText variant="caption" color="muted">
                এক ক্লিকে পরীক্ষা
              </AppText>
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.presetRow, { gap: spacing.xs }]}
          >
            {VOICE_PRESET_COMMANDS.map((preset) => (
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
            title="ভয়েস কমান্ড ইতিহাস"
            actionLabel={historyItems.length > 0 ? 'মুছুন' : undefined}
            onActionPress={historyItems.length > 0 ? clearHistory : undefined}
            rightSlot={
              historyItems.length === 0 ? (
                <AppText variant="caption" color="muted" tabular>
                  ০ টি
                </AppText>
              ) : undefined
            }
          />

          {historyItems.length === 0 ? (
            <EmptyState
              title="ইতিহাস খালি"
              description="নতুন ভয়েস প্রশ্ন করলে এখানে সংরক্ষিত থাকবে।"
            />
          ) : (
            <AppCard padding="none">
              {historyItems.map((item, idx) => (
                <React.Fragment key={`${item.id}-${idx}`}>
                  <ListItem
                    title={item.recognizedText}
                    subtitle={`${item.replyText}\n${formatDateTimeBn(item.createdAt)}`}
                    leftIcon={
                      <History
                        size={16}
                        strokeWidth={1.5}
                        color={colors.textSecondary}
                      />
                    }
                    rightContent={
                      item.actionExecuted ? (
                        <AppBadge label="সংরক্ষিত" tone="positive" />
                      ) : (
                        <AppIconButton
                          accessibilityLabel="আবার চালান"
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
