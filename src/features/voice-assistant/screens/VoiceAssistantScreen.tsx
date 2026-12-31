import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useRouter } from 'expo-router';
import {
  Check,
  History,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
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
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useVoiceHistoryStore } from '@/lib/stores/voiceHistory.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { useVoiceCapabilitiesQuery } from '../hooks/useVoiceAssistant';
import type {
  PendingVoiceAction,
  VoiceConversationTurn,
  VoiceResolutionResult,
} from '../types/voice.types';
import {
  detectVoiceConfirmOrCancel,
  executeVoicePendingAction,
  getVoicePresetCommands,
  processAudioVoiceCommand,
  processBanglaVoiceCommand,
} from '../utils/voiceCommandEngine';
import {
  isWebSpeechRecognitionSupported,
  readAudioUriAsBase64,
  speakNaturalVoiceReply,
  startWebSilenceMonitor,
  startWebSpeechRecognition,
  stopVoiceReply,
  unlockWebAudioPlayback,
  warmUpSpeechVoices,
  type WebSilenceMonitorSession,
  type WebSpeechSession,
} from '../utils/voiceSpeech';

type ListeningPhase = 'idle' | 'listening' | 'processing';
type RecordingBackendMode = 'none' | 'expo-audio' | 'web-speech';

const MAX_RECORDING_MS = 25_000;
const HOLD_THRESHOLD_MS = 420;
const METERING_SPEECH_THRESHOLD_DBFS = -38;
const METERING_SILENCE_THRESHOLD_DBFS = -46;
const METERING_SILENCE_STOP_MS = 1400;

export function VoiceAssistantScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const presetCommands = getVoicePresetCommands(locale);

  const capabilitiesQuery = useVoiceCapabilitiesQuery();
  const capabilities = capabilitiesQuery.data;
  const voiceEnabled = capabilities?.voiceAssistantEnabled ?? true;
  const aiSpeechEnabled = Boolean(capabilities?.aiSpeechEnabled);
  const neuralVoiceEnabled = Boolean(
    capabilities?.neuralVoiceEnabled ?? capabilities?.aiSpeechEnabled
  );
  const useNeuralSpeech = Boolean(
    neuralVoiceEnabled || !capabilitiesQuery.isFetched
  );
  const webSpeechAvailable = isWebSpeechRecognitionSupported();

  const audioRecorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(audioRecorder, 150);

  const historyItems = useVoiceHistoryStore((s) => s.items);
  const addHistoryItem = useVoiceHistoryStore((s) => s.addHistoryItem);
  const markActionExecuted = useVoiceHistoryStore((s) => s.markActionExecuted);
  const clearHistory = useVoiceHistoryStore((s) => s.clearHistory);

  const [phase, setPhase] = useState<ListeningPhase>('idle');
  const [recordingMode, setRecordingMode] =
    useState<RecordingBackendMode>('none');
  const [liveTalkMode, setLiveTalkMode] = useState(false);
  const [speechDetected, setSpeechDetected] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [activeResult, setActiveResult] =
    useState<VoiceResolutionResult | null>(null);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [confirmPending, setConfirmPending] = useState(false);

  const webSpeechSessionRef = useRef<WebSpeechSession | null>(null);
  const webSilenceMonitorRef = useRef<WebSilenceMonitorSession | null>(null);
  const autoStopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveAutoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const ttsSafetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const phaseRef = useRef<ListeningPhase>('idle');
  const recordingModeRef = useRef<RecordingBackendMode>('none');
  const liveTalkModeRef = useRef(false);
  const activeResultRef = useRef<VoiceResolutionResult | null>(null);
  const activeHistoryIdRef = useRef<string | null>(null);
  const recentTurnsRef = useRef<VoiceConversationTurn[]>([]);
  const pressStartMsRef = useRef<number>(0);
  const isPressHeldRef = useRef(false);
  const nativeSpeechSeenRef = useRef(false);
  const nativeSilenceSinceRef = useRef<number | null>(null);
  const finishingRecordingRef = useRef(false);
  const finishRecordingRef = useRef<(() => Promise<void>) | null>(null);
  const startListeningRef = useRef<(() => Promise<void>) | null>(null);

  const [pulseScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    recordingModeRef.current = recordingMode;
  }, [recordingMode]);

  useEffect(() => {
    liveTalkModeRef.current = liveTalkMode;
  }, [liveTalkMode]);

  useEffect(() => {
    activeResultRef.current = activeResult;
  }, [activeResult]);

  useEffect(() => {
    activeHistoryIdRef.current = activeHistoryId;
  }, [activeHistoryId]);

  const stopSpeech = () => {
    if (ttsSafetyTimeoutRef.current) {
      clearTimeout(ttsSafetyTimeoutRef.current);
      ttsSafetyTimeoutRef.current = null;
    }
    if (liveAutoListenTimerRef.current) {
      clearTimeout(liveAutoListenTimerRef.current);
      liveAutoListenTimerRef.current = null;
    }
    stopVoiceReply();
    setIsSpeaking(false);
  };

  const stopSilenceWatchers = () => {
    if (autoStopTimeoutRef.current) {
      clearTimeout(autoStopTimeoutRef.current);
      autoStopTimeoutRef.current = null;
    }
    if (webSilenceMonitorRef.current) {
      webSilenceMonitorRef.current.stop();
      webSilenceMonitorRef.current = null;
    }
    nativeSpeechSeenRef.current = false;
    nativeSilenceSinceRef.current = null;
    setSpeechDetected(false);
  };

  const speakResponse = (
    replyText: string,
    spokenText?: string,
    allowLiveFollowUp = true
  ) => {
    stopSpeech();
    setIsSpeaking(true);

    const handleSpeechDone = () => {
      if (ttsSafetyTimeoutRef.current) {
        clearTimeout(ttsSafetyTimeoutRef.current);
        ttsSafetyTimeoutRef.current = null;
      }
      setIsSpeaking(false);
      if (
        allowLiveFollowUp &&
        liveTalkModeRef.current &&
        phaseRef.current === 'idle'
      ) {
        liveAutoListenTimerRef.current = setTimeout(() => {
          liveAutoListenTimerRef.current = null;
          if (liveTalkModeRef.current && phaseRef.current === 'idle') {
            void startListeningRef.current?.();
          }
        }, 380);
      }
    };

    void speakNaturalVoiceReply({
      text: replyText,
      spokenText,
      locale,
      useNeuralVoice: useNeuralSpeech,
      onQuotaExhausted: () => {
        showToast(
          bi(
            'আজকের প্রিমিয়াম কণ্ঠের ফ্রি লিমিট শেষ — এখন সাধারণ কণ্ঠ বাজছে',
            'Daily free neural voice limit reached — using standard device voice'
          ),
          'info'
        );
      },
      onFinish: handleSpeechDone,
      onError: () => {
        if (ttsSafetyTimeoutRef.current) {
          clearTimeout(ttsSafetyTimeoutRef.current);
          ttsSafetyTimeoutRef.current = null;
        }
        setIsSpeaking(false);
      },
    });

    ttsSafetyTimeoutRef.current = setTimeout(() => {
      ttsSafetyTimeoutRef.current = null;
      setIsSpeaking(false);
    }, 28_000);
  };

  useEffect(() => {
    void warmUpSpeechVoices();
  }, []);

  useEffect(() => {
    if (phase !== 'listening') {
      Animated.timing(pulseScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.12,
          duration: 420,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseScale, {
          toValue: 1.02,
          duration: 420,
          useNativeDriver: Platform.OS !== 'web',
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
      if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
      if (liveAutoListenTimerRef.current)
        clearTimeout(liveAutoListenTimerRef.current);
      if (ttsSafetyTimeoutRef.current) clearTimeout(ttsSafetyTimeoutRef.current);
      webSilenceMonitorRef.current?.stop();
      webSpeechSessionRef.current?.abort();
      stopVoiceReply();
    };
  }, []);

  const invalidateAfterMutation = () => {
    void queryClient.invalidateQueries({ queryKey: ['expenses', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['cashbook', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['reports', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['notifications', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['customers', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['suppliers', shopId] });
    void queryClient.invalidateQueries({ queryKey: ['payments', shopId] });
  };

  const confirmPendingAction = async (
    action: PendingVoiceAction,
    baseResult: VoiceResolutionResult
  ) => {
    setConfirmPending(true);
    try {
      await executeVoicePendingAction(shopId, userId, action);
      if (activeHistoryIdRef.current) {
        markActionExecuted(activeHistoryIdRef.current);
      }
      const confirmedReply = bi(
        `ধন্যবাদ! ${action.summaryText} সফলভাবে হিসাবের খাতায় লিখে রাখা হয়েছে।`,
        `Done! ${action.summaryText} has been saved.`
      );
      setActiveResult({
        ...baseResult,
        replyText: confirmedReply,
        spokenText: confirmedReply,
        pendingAction: null,
      });
      invalidateAfterMutation();
      showToast(
        bi('হিসাব সফলভাবে সংরক্ষিত হয়েছে', 'Saved from voice assistant'),
        'success'
      );
      speakResponse(confirmedReply, confirmedReply, true);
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

  const cancelPendingAction = (baseResult: VoiceResolutionResult) => {
    const cancelReply = bi(
      'ঠিক আছে, কাজটি বাতিল করা হয়েছে।',
      'Okay, cancelled.'
    );
    setActiveResult({
      ...baseResult,
      replyText: cancelReply,
      spokenText: cancelReply,
      pendingAction: null,
    });
    speakResponse(cancelReply, cancelReply, true);
  };

  const pushConversationTurn = (userText: string, modelText: string) => {
    const next: VoiceConversationTurn[] = [
      ...recentTurnsRef.current,
      { role: 'user' as const, text: userText.slice(0, 500) },
      { role: 'model' as const, text: modelText.slice(0, 500) },
    ].slice(-6);
    recentTurnsRef.current = next;
  };

  const applyResolvedResult = (
    commandText: string,
    result: VoiceResolutionResult
  ) => {
    const currentPending = activeResultRef.current?.pendingAction;
    if (currentPending) {
      const decision = detectVoiceConfirmOrCancel(result.recognizedText);
      if (decision === 'confirm') {
        setCommandInput(result.recognizedText);
        void confirmPendingAction(currentPending, activeResultRef.current!);
        return;
      }
      if (decision === 'cancel') {
        setCommandInput(result.recognizedText);
        cancelPendingAction(activeResultRef.current!);
        return;
      }
    }

    setActiveResult(result);
    const createdId = addHistoryItem({
      commandText,
      recognizedText: result.recognizedText,
      replyText: result.replyText,
      intent: result.intent,
      actionExecuted: false,
    });
    setActiveHistoryId(createdId);
    if (result.recognizedText) {
      setCommandInput(result.recognizedText);
    }
    pushConversationTurn(result.recognizedText || commandText, result.replyText);
    speakResponse(result.replyText, result.spokenText, true);
  };

  const runCommand = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!voiceEnabled) {
      showToast(
        bi(
          'সেটিংস থেকে ভয়েস সহায়ক চালু করুন',
          'Enable Voice Assistant in Settings first'
        ),
        'warning'
      );
      return;
    }

    const currentPending = activeResultRef.current?.pendingAction;
    if (currentPending) {
      const decision = detectVoiceConfirmOrCancel(trimmed);
      if (decision === 'confirm') {
        await confirmPendingAction(currentPending, activeResultRef.current!);
        return;
      }
      if (decision === 'cancel') {
        cancelPendingAction(activeResultRef.current!);
        return;
      }
    }

    unlockWebAudioPlayback();
    stopSpeech();
    setPhase('processing');
    try {
      const result = await processBanglaVoiceCommand(
        trimmed,
        shopId,
        locale,
        recentTurnsRef.current
      );
      applyResolvedResult(trimmed, result);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi(
              'কথাটি বুঝতে সমস্যা হয়েছে — আবার বলুন',
              'Could not understand command — please try again'
            ),
        'error'
      );
    } finally {
      setPhase('idle');
    }
  };

  const abortAudioRecordingSilent = async (message?: string) => {
    if (finishingRecordingRef.current) return;
    finishingRecordingRef.current = true;
    stopSilenceWatchers();
    setRecordingMode('none');
    try {
      await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch {
      // ignore stop cleanup
    } finally {
      finishingRecordingRef.current = false;
      setPhase('idle');
    }
    if (message) {
      showToast(message, 'info');
    }
  };

  const finishAudioRecording = async () => {
    if (finishingRecordingRef.current) return;
    finishingRecordingRef.current = true;
    stopSilenceWatchers();
    setRecordingMode('none');
    setPhase('processing');
    try {
      await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const uri = audioRecorder.uri;
      if (!uri) {
        showToast(
          bi('কোনো কথা শোনা যায়নি — আবার বলুন', 'No speech captured'),
          'warning'
        );
        return;
      }
      const { audioBase64, mimeType } = await readAudioUriAsBase64(uri);
      const result = await processAudioVoiceCommand({
        audioBase64,
        mimeType,
        locale,
        recentTurns: recentTurnsRef.current,
      });
      applyResolvedResult(result.recognizedText, result);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi(
              'কথাটি স্পষ্ট শোনা যায়নি — আরেকবার বলুন',
              'Could not hear clearly — please try again'
            ),
        'error'
      );
    } finally {
      finishingRecordingRef.current = false;
      setPhase('idle');
    }
  };

  useEffect(() => {
    finishRecordingRef.current = finishAudioRecording;
  });

  // Native iOS/Android auto-silence detection using expo-audio metering.
  useEffect(() => {
    if (
      Platform.OS === 'web' ||
      phase !== 'listening' ||
      recordingMode !== 'expo-audio' ||
      typeof recorderState.metering !== 'number'
    ) {
      return;
    }

    const db = recorderState.metering;
    const now = Date.now();
    if (db >= METERING_SPEECH_THRESHOLD_DBFS) {
      nativeSpeechSeenRef.current = true;
      nativeSilenceSinceRef.current = null;
      return;
    }

    if (nativeSpeechSeenRef.current && db <= METERING_SILENCE_THRESHOLD_DBFS) {
      if (nativeSilenceSinceRef.current === null) {
        nativeSilenceSinceRef.current = now;
      } else if (
        now - nativeSilenceSinceRef.current >= METERING_SILENCE_STOP_MS &&
        !finishingRecordingRef.current
      ) {
        void finishRecordingRef.current?.();
      }
    }
  }, [phase, recordingMode, recorderState.metering]);

  const startListening = async () => {
    if (!voiceEnabled) {
      showToast(
        bi(
          'দোকানের সেটিংস থেকে ভয়েস সহায়ক চালু করুন',
          'Enable Voice Assistant in shop settings'
        ),
        'warning'
      );
      return;
    }

    if (phaseRef.current !== 'idle') return;
    stopSpeech();
    stopSilenceWatchers();

    if (aiSpeechEnabled) {
      try {
        const perm = await AudioModule.requestRecordingPermissionsAsync();
        if (!perm.granted) {
          showToast(
            bi(
              'কথা বলার জন্য মাইক্রোফোনের অনুমতি দিন',
              'Please allow microphone permission'
            ),
            'error'
          );
          setLiveTalkMode(false);
          return;
        }
        await setAudioModeAsync({
          playsInSilentMode: true,
          allowsRecording: true,
        });
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
        setRecordingMode('expo-audio');
        setPhase('listening');

        autoStopTimeoutRef.current = setTimeout(() => {
          if (phaseRef.current === 'listening') {
            void finishAudioRecording();
          }
        }, MAX_RECORDING_MS);

        if (Platform.OS === 'web') {
          void startWebSilenceMonitor({
            onSpeechStart: () => setSpeechDetected(true),
            onSilenceStop: () => {
              if (
                phaseRef.current === 'listening' &&
                !isPressHeldRef.current
              ) {
                void finishAudioRecording();
              }
            },
            onNoSpeechTimeout: () => {
              if (
                phaseRef.current === 'listening' &&
                !isPressHeldRef.current
              ) {
                setLiveTalkMode(false);
                void abortAudioRecordingSilent(
                  bi(
                    'কোনো কথা শোনা যায়নি — আবার মাইকে চাপ দিয়ে বলুন',
                    'No speech detected — tap the mic and speak'
                  )
                );
              }
            },
          }).then((session) => {
            if (phaseRef.current === 'listening') {
              webSilenceMonitorRef.current = session;
            } else {
              session?.stop();
            }
          });
        }
        return;
      } catch (err) {
        setLiveTalkMode(false);
        showToast(
          err instanceof Error
            ? err.message
            : bi(
                'মাইক্রোফোন চালু করা যায়নি — নিচে প্রশ্ন লিখুন',
                'Could not start microphone — type below'
              ),
          'error'
        );
        setPhase('idle');
        setRecordingMode('none');
        return;
      }
    }

    if (webSpeechAvailable) {
      let submitted = false;
      const session = startWebSpeechRecognition(locale, {
        onInterimText: (text) => {
          setSpeechDetected(true);
          setCommandInput(text);
        },
        onFinalText: (text) => {
          if (submitted) return;
          submitted = true;
          webSpeechSessionRef.current = null;
          setRecordingMode('none');
          void runCommand(text);
        },
        onError: (code) => {
          webSpeechSessionRef.current = null;
          setRecordingMode('none');
          setPhase('idle');
          setSpeechDetected(false);
          setLiveTalkMode(false);
          const msg =
            code === 'not-allowed' || code === 'service-not-allowed'
              ? bi(
                  'মাইক্রোফোনের অনুমতি দেওয়া হয়নি',
                  'Microphone permission denied'
                )
              : bi(
                  'কোনো কথা শোনা যায়নি, আবার বলুন',
                  'No speech detected — try again'
                );
          showToast(msg, 'warning');
        },
        onEnd: () => {
          webSpeechSessionRef.current = null;
          if (!submitted) {
            setRecordingMode('none');
            setPhase('idle');
            setSpeechDetected(false);
          }
        },
      });
      if (session) {
        webSpeechSessionRef.current = session;
        setRecordingMode('web-speech');
        setPhase('listening');
        return;
      }
    }

    showToast(
      bi(
        'সরাসরি কথা বলতে মাইকের অনুমতি দিন অথবা নিচের ঘরে লিখুন',
        'Allow microphone access or type your question below'
      ),
      'info'
    );
  };

  useEffect(() => {
    startListeningRef.current = startListening;
  });

  const stopListeningNow = async () => {
    if (recordingModeRef.current === 'web-speech') {
      webSpeechSessionRef.current?.stop();
      webSpeechSessionRef.current = null;
      return;
    }
    if (recordingModeRef.current === 'expo-audio') {
      await finishAudioRecording();
      return;
    }
    setPhase('idle');
    setRecordingMode('none');
  };

  const handleMicPressIn = () => {
    unlockWebAudioPlayback();
    pressStartMsRef.current = Date.now();
    isPressHeldRef.current = true;
    if (phaseRef.current === 'idle') {
      void startListening();
    } else if (phaseRef.current === 'listening') {
      // Quick second tap also lets the user finish immediately if desired.
      isPressHeldRef.current = false;
      void stopListeningNow();
    }
  };

  const handleMicPressOut = () => {
    const heldMs = Date.now() - pressStartMsRef.current;
    isPressHeldRef.current = false;
    if (heldMs >= HOLD_THRESHOLD_MS && phaseRef.current === 'listening') {
      void stopListeningNow();
    }
  };

  const handleToggleLiveTalk = () => {
    unlockWebAudioPlayback();
    if (liveTalkMode) {
      setLiveTalkMode(false);
      stopSpeech();
      if (phase === 'listening') {
        void abortAudioRecordingSilent();
      }
      return;
    }
    setLiveTalkMode(true);
    if (phase === 'idle') {
      void startListening();
    }
  };

  const handlePlayVoiceGuide = () => {
    unlockWebAudioPlayback();
    const guideText = bi(
      'আসসালামু আলাইকুম! আমি আপনার দোকানের হিসাবের সাথী। নিচের বড় মাইক বাটনে একবার চাপ দিয়ে অথবা চেপে ধরে আপনার দোকানের যেকোনো কথা বলুন। যেমন, আজকের বিক্রি কত, কোন পণ্য বেশি বিক্রি হয়েছে, বা নাস্তা খরচ ২০০ টাকা লিখ। কথা শেষ করে চুপ করলেই আমি সাথে সাথে উত্তর শুনিয়ে দেবো।',
      'Hello! I am your shop accounting assistant. Tap or hold the big microphone button and ask anything about your shop, such as today sales, best selling items, or record expense 200 taka. Simply pause when done and I will answer automatically.'
    );
    speakResponse(guideText, guideText, false);
  };

  const handleSpeakToggle = () => {
    unlockWebAudioPlayback();
    if (!activeResult) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    speakResponse(activeResult.replyText, activeResult.spokenText, false);
  };

  const handleConfirmPendingAction = async () => {
    if (!activeResult?.pendingAction) return;
    await confirmPendingAction(activeResult.pendingAction, activeResult);
  };

  const handleCancelPendingAction = () => {
    if (!activeResult) return;
    stopSpeech();
    cancelPendingAction(activeResult);
  };

  const activeDurationSec = Math.round((recorderState.durationMillis ?? 0) / 1000);
  const effectiveSpeechDetected =
    speechDetected ||
    (phase === 'listening' &&
      typeof recorderState.metering === 'number' &&
      recorderState.metering >= METERING_SPEECH_THRESHOLD_DBFS);

  const stageBadgeLabel =
    phase === 'listening'
      ? effectiveSpeechDetected
        ? bi(
            `শুনছি (${digits(activeDurationSec)} সে.) — থামলেই উত্তর দেবে`,
            `Hearing (${activeDurationSec}s) — auto-sends on pause`
          )
        : bi(
            `শুনছি (${digits(activeDurationSec)} সে.) — এখনই কথা বলুন`,
            `Listening (${activeDurationSec}s) — speak now`
          )
      : phase === 'processing'
        ? bi('হিসাব মিলিয়ে উত্তর দেখছি...', 'Checking your shop accounts...')
        : isSpeaking
          ? bi('উত্তর শোনানো হচ্ছে...', 'Speaking answer...')
          : liveTalkMode
            ? bi('সরাসরি কথোপকথন চালু আছে', 'Live Conversation Active')
            : bi('ভয়েস সহায়ক প্রস্তুত', 'Voice Assistant Ready');

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title={bi('কথার সহায়ক', 'Voice Assistant')}
          subtitle={bi(
            'শুধু মুখে বলুন — দোকানের সব হিসাব শুনে নিন',
            'Speak naturally — hear your shop accounts anytime'
          )}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        {!voiceEnabled ? (
          <AppCard
            padding="md"
            style={{
              backgroundColor: colors.warningSubtle,
              borderColor: colors.warning,
            }}
          >
            <View style={{ gap: spacing.sm }}>
              <AppText variant="body" weight="semibold">
                {bi(
                  'দোকানের সেটিংস থেকে ভয়েস সহায়ক বন্ধ করা আছে',
                  'Voice Assistant is disabled in shop settings'
                )}
              </AppText>
              <AppButton
                label={bi('সেটিংসে যান', 'Open Settings')}
                size="sm"
                variant="secondary"
                leftIcon={
                  <Settings
                    size={15}
                    strokeWidth={1.5}
                    color={colors.textPrimary}
                  />
                }
                onPress={() => router.push(ROUTES.settings.index)}
              />
            </View>
          </AppCard>
        ) : null}

        <AppCard padding="lg">
          <View style={styles.micStage}>
            <View style={styles.micTitleWrap}>
              <AppBadge
                label={stageBadgeLabel}
                tone={
                  phase === 'listening'
                    ? 'warning'
                    : isSpeaking || liveTalkMode
                      ? 'positive'
                      : 'accent'
                }
              />
              <AppText variant="body" weight="semibold" align="center">
                {phase === 'listening'
                  ? bi(
                      'এখন বাংলা বা ইংরেজিতে বলুন',
                      'Speak in Bengali or English'
                    )
                  : bi(
                      'টিপে ধরে বলুন বা একবার চাপ দিন',
                      'Hold to talk, or tap once & speak'
                    )}
              </AppText>
              <AppText variant="caption" color="muted" align="center">
                {bi(
                  'কথা শেষ করে চুপ করলেই অটো উত্তর বলবে — লিখে পড়ার দরকার নেই।',
                  'Stops automatically when you pause speaking — hands-free & easy for everyone.'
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
                        : liveTalkMode
                          ? colors.positiveSubtle
                          : colors.accentMuted,
                    borderColor:
                      phase === 'listening'
                        ? colors.warning
                        : liveTalkMode
                          ? colors.positive
                          : colors.borderStrong,
                    borderRadius: radius.lg,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  disabled={!voiceEnabled || phase === 'processing'}
                  accessibilityLabel={
                    phase === 'listening'
                      ? bi('কথা বলা শেষ হলে ছেড়ে দিন', 'Release or tap to send')
                      : bi('ভয়েস কমান্ড বলুন', 'Speak voice command')
                  }
                  onPressIn={handleMicPressIn}
                  onPressOut={handleMicPressOut}
                  style={({ pressed }) => [
                    styles.micButton,
                    {
                      backgroundColor: !voiceEnabled
                        ? colors.borderStrong
                        : phase === 'listening'
                          ? colors.negative
                          : colors.primaryActionBg,
                      borderRadius: radius.md,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  {phase === 'listening' ? (
                    <MicOff
                      size={32}
                      strokeWidth={1.6}
                      color={colors.primaryActionText}
                    />
                  ) : (
                    <Mic
                      size={32}
                      strokeWidth={1.6}
                      color={colors.primaryActionText}
                    />
                  )}
                </Pressable>
              </Animated.View>
            </View>

            <View style={[styles.quickControlsRow, { gap: spacing.xs }]}>
              <View style={styles.flexControlBtn}>
                <AppButton
                  fullWidth
                  label={
                    liveTalkMode
                      ? bi('লাইভ কথা বন্ধ', 'Stop Live')
                      : bi('লাইভ কথা', 'Live Talk')
                  }
                  variant={liveTalkMode ? 'primary' : 'secondary'}
                  size="sm"
                  leftIcon={
                    <Radio
                      size={15}
                      strokeWidth={1.6}
                      color={
                        liveTalkMode
                          ? colors.primaryActionText
                          : colors.textPrimary
                      }
                    />
                  }
                  onPress={handleToggleLiveTalk}
                />
              </View>
              <View style={styles.flexControlBtn}>
                <AppButton
                  fullWidth
                  label={
                    isSpeaking
                      ? bi('থামুন', 'Stop Audio')
                      : bi('নিয়ম শুনুন', 'Hear Guide')
                  }
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    isSpeaking ? (
                      <VolumeX
                        size={15}
                        strokeWidth={1.6}
                        color={colors.textPrimary}
                      />
                    ) : (
                      <Volume2
                        size={15}
                        strokeWidth={1.6}
                        color={colors.textPrimary}
                      />
                    )
                  }
                  onPress={isSpeaking ? stopSpeech : handlePlayVoiceGuide}
                />
              </View>
            </View>

            <View style={[styles.manualInputRow, { gap: spacing.xs }]}>
              <View style={{ flex: 1 }}>
                <AppInput
                  editable={voiceEnabled}
                  placeholder={bi(
                    'চাইলে এখানেও লিখতে পারেন — যেকোনো প্রশ্ন...',
                    'Or type any shop question here...'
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
                disabled={!voiceEnabled || phase === 'processing'}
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
              rightSlot={
                <AppBadge
                  label={bi('হিসাবপত্র সহায়ক', 'HisabPottro Assistant')}
                  tone="positive"
                />
              }
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <View>
                  <AppText variant="caption" color="muted">
                    {bi('আপনি বলেছেন', 'You asked')}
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
                      <AppText
                        variant="caption"
                        weight="semibold"
                        color="secondary"
                      >
                        {bi('সহায়কের উত্তর', 'Assistant Reply')}
                      </AppText>
                    </View>
                    <AppButton
                      label={
                        isSpeaking
                          ? bi('থামুন', 'Stop')
                          : bi('আবার শুনুন', 'Listen')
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
                    <AppText variant="caption" color="muted">
                      {bi(
                        'টিপস: মুখে শুধু "হ্যাঁ" বললেও সেভ হবে, "না" বললে বাতিল হবে।',
                        'Tip: Just say "Yes" to save or "No" to cancel.'
                      )}
                    </AppText>
                    <View style={[styles.confirmBtns, { gap: spacing.sm }]}>
                      <View style={styles.flexConfirmBtn}>
                        <AppButton
                          fullWidth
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
                        />
                      </View>
                      <View style={styles.flexConfirmBtn}>
                        <AppButton
                          fullWidth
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
                        />
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            </AppCard>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi('সহজ কিছু উদাহরণ', 'Quick Examples')}
            rightSlot={
              <AppText variant="caption" color="muted">
                {bi('এক ক্লিকে শুনুন', 'One-tap hear')}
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
            onActionPress={
              historyItems.length > 0
                ? () => {
                    recentTurnsRef.current = [];
                    clearHistory();
                  }
                : undefined
            }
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
                        <View style={{ padding: spacing.xs }}>
                          <RotateCcw
                            size={15}
                            strokeWidth={1.5}
                            color={colors.textMuted}
                          />
                        </View>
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
    width: 108,
    height: 108,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickControlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    alignItems: 'center',
  },
  flexControlBtn: {
    flexGrow: 1,
    flexBasis: 120,
    minWidth: 0,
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
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  flexConfirmBtn: {
    flexGrow: 1,
    flexBasis: 125,
    minWidth: 0,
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
