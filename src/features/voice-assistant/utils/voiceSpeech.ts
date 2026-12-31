import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import { tokenStorage } from '@/lib/api/tokenStorage';
import type { AppLocale } from '@/lib/stores/session.store';

import { voiceRepository } from '../repository/voiceRepository';

interface BrowserSpeechRecognitionAlternative {
  readonly transcript?: string;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal?: boolean;
  readonly [index: number]: BrowserSpeechRecognitionAlternative | undefined;
}

interface BrowserSpeechRecognitionEvent {
  readonly results?: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  readonly error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechCtor = new () => BrowserSpeechRecognition;

const EN_TO_BN: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

const BN_TO_EN: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function formatClientTextForSpeech(
  rawText: string,
  locale: AppLocale
): string {
  let out = rawText
    .replace(/[*_`#]/g, '')
    .replace(/[“”"']/g, '')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*;\s*/g, ', ');

  out = out
    .replace(
      /(^|[\s(,.:;—-])(-?)\s*৳\s*([০-৯0-9,]+(?:\.[০-৯0-9]+)?)/g,
      (_m, lead: string, neg: string, numRaw: string) => {
        const enNum = numRaw.replace(/[০-৯]/g, (d) => BN_TO_EN[d] ?? d).replace(/,/g, '');
        const [intStr = '0', decStr = ''] = enNum.split('.');
        const poisha = decStr ? Number(decStr.padEnd(2, '0').slice(0, 2)) : 0;

        if (locale === 'bn') {
          const prefix = neg ? 'ঘাটতি ' : '';
          const intBn = intStr.replace(/[0-9]/g, (d) => EN_TO_BN[d] ?? d);
          if (poisha > 0) {
            const poishaBn = String(poisha).replace(/[0-9]/g, (d) => EN_TO_BN[d] ?? d);
            return `${lead}${prefix}${intBn} টাকা ${poishaBn} পয়সা`;
          }
          return `${lead}${prefix}${intBn} টাকা`;
        }

        const prefix = neg ? 'minus ' : '';
        if (poisha > 0) {
          return `${lead}${prefix}${intStr} taka ${poisha} poisha`;
        }
        return `${lead}${prefix}${intStr} taka`;
      }
    )
    .replace(/ঘাটতি\s+ঘাটতি/g, 'ঘাটতি');

  out = out.replace(/([০-৯0-9]+(?:\.[০-৯0-9]+)?)%/g, (_m, n: string) =>
    locale === 'bn' ? `${n} শতাংশ` : `${n} percent`
  );
  out = out.replace(
    /([০-৯0-9]),([০-৯0-9])/g,
    (_m, a: string, b: string) => `${a}${b}`
  );
  out = out.replace(
    /([০-৯0-9]+)\.(?:০০|00)(?=\s*(?:টাকা(?:[\s।,!?;.]|$)|taka\b))/gi,
    '$1'
  );

  return out.replace(/\s+/g, ' ').trim();
}

function getSpeechRecognitionCtor(): BrowserSpeechCtor | null {
  if (Platform.OS !== 'web' || typeof globalThis === 'undefined') {
    return null;
  }
  const win = globalThis as unknown as {
    SpeechRecognition?: BrowserSpeechCtor;
    webkitSpeechRecognition?: BrowserSpeechCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isWebSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface WebSpeechSession {
  readonly stop: () => void;
  readonly abort: () => void;
}

export function startWebSpeechRecognition(
  locale: AppLocale,
  callbacks: {
    readonly onInterimText: (text: string) => void;
    readonly onFinalText: (text: string) => void;
    readonly onError: (errorCode: string) => void;
    readonly onEnd: () => void;
  }
): WebSpeechSession | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = locale === 'en' ? 'en-US' : 'bn-BD';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finished = false;
  let lastTranscript = '';

  recognition.onresult = (event) => {
    const list = event.results;
    if (!list) return;
    let combined = '';
    let hasFinal = false;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      const text = item?.[0]?.transcript ?? '';
      combined += text;
      if (item?.isFinal) {
        hasFinal = true;
      }
    }
    const clean = combined.trim();
    if (!clean) return;
    lastTranscript = clean;
    callbacks.onInterimText(clean);
    if (hasFinal && !finished) {
      finished = true;
      callbacks.onFinalText(clean);
    }
  };

  recognition.onerror = (event) => {
    callbacks.onError(event.error ?? 'unknown');
  };

  recognition.onend = () => {
    if (!finished && lastTranscript) {
      finished = true;
      callbacks.onFinalText(lastTranscript);
    }
    callbacks.onEnd();
  };

  recognition.start();
  return {
    stop: () => recognition.stop(),
    abort: () => recognition.abort(),
  };
}

export interface WebSilenceMonitorSession {
  readonly stop: () => void;
}

/**
 * Monitors browser mic volume via Web Audio API and fires `onSilenceStop` cleanly
 * once speech begins and then pauses for ~1.3s — eliminating manual double-tap stop.
 */
export async function startWebSilenceMonitor(callbacks: {
  readonly onSpeechStart?: () => void;
  readonly onSilenceStop: () => void;
  readonly onNoSpeechTimeout?: () => void;
}): Promise<WebSilenceMonitorSession | null> {
  if (
    Platform.OS !== 'web' ||
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof globalThis === 'undefined'
  ) {
    return null;
  }

  const win = globalThis as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
  if (!AudioCtx) return null;

  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(() => undefined);
      audioCtx = null;
    }
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const startedAt = Date.now();
    let speechStarted = false;
    let silenceSince: number | null = null;

    intervalId = setInterval(() => {
      if (closed) return;
      analyser.getByteTimeDomainData(data);
      let sumSquares = 0;
      for (let i = 0; i < data.length; i += 1) {
        const sample = (data[i]! - 128) / 128;
        sumSquares += sample * sample;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      const now = Date.now();

      if (rms >= 0.022) {
        if (!speechStarted) {
          speechStarted = true;
          callbacks.onSpeechStart?.();
        }
        silenceSince = null;
      } else if (speechStarted) {
        if (silenceSince === null) {
          silenceSince = now;
        } else if (now - silenceSince >= 1300) {
          cleanup();
          callbacks.onSilenceStop();
        }
      } else if (now - startedAt >= 6500) {
        cleanup();
        callbacks.onNoSpeechTimeout?.();
      }
    }, 120);

    return { stop: cleanup };
  } catch {
    cleanup();
    return null;
  }
}

let cachedBnVoiceId: string | undefined;
let cachedEnVoiceId: string | undefined;

function scoreOsVoice(
  v: { readonly identifier?: string; readonly name?: string; readonly language?: string },
  targetLocale: AppLocale
): number {
  const lang = (v.language ?? '').toLowerCase();
  const name = (v.name ?? '').toLowerCase();
  const matchesLocale =
    targetLocale === 'en'
      ? lang.startsWith('en')
      : lang.startsWith('bn');
  if (!matchesLocale) return -1;

  let score = targetLocale === 'bn' && lang === 'bn-bd' ? 20 : 10;
  if (name.includes('natural') || name.includes('neural')) score += 40;
  if (name.includes('online')) score += 20;
  if (name.includes('google')) score += 25;
  if (
    name.includes('nabani') ||
    name.includes('nabanita') ||
    name.includes('tanishaa') ||
    name.includes('bashkar') ||
    name.includes('pradeep')
  ) {
    score += 30;
  }
  return score;
}

export async function warmUpSpeechVoices(): Promise<void> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!Array.isArray(voices) || voices.length === 0) return;

    const bestBn = [...voices]
      .map((v) => ({ v, score: scoreOsVoice(v, 'bn') }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)[0]?.v;
    if (bestBn?.identifier) {
      cachedBnVoiceId = bestBn.identifier;
    }

    const bestEn = [...voices]
      .map((v) => ({ v, score: scoreOsVoice(v, 'en') }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)[0]?.v;
    if (bestEn?.identifier) {
      cachedEnVoiceId = bestEn.identifier;
    }
  } catch {
    // ignore OS voice discovery errors
  }
}

let sharedWebAudioCtx: AudioContext | null = null;
let activeWebBufferSource: AudioBufferSourceNode | null = null;

function getOrCreateWebAudioCtx(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof globalThis === 'undefined') {
    return null;
  }
  const win = globalThis as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedWebAudioCtx || sharedWebAudioCtx.state === 'closed') {
    sharedWebAudioCtx = new Ctor();
  }
  return sharedWebAudioCtx;
}

/**
 * Unlocks Web Audio synchronously inside any tap/click handler so delayed
 * server-synthesized Gemini neural WAV replies play without autoplay blocks.
 */
export function unlockWebAudioPlayback(): void {
  try {
    const ctx = getOrCreateWebAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const silentBuffer = ctx.createBuffer(1, 1, 22_050);
    const src = ctx.createBufferSource();
    src.buffer = silentBuffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // ignore unlock failures on unsupported environments
  }
}

export function speakVoiceReply(
  text: string,
  locale: AppLocale,
  callbacks?: {
    readonly onFinish?: () => void;
    readonly onError?: () => void;
  }
): void {
  const spoken = formatClientTextForSpeech(text, locale);
  const preferredVoice = locale === 'en' ? cachedEnVoiceId : cachedBnVoiceId;
  void Speech.stop();
  Speech.speak(spoken, {
    language: locale === 'en' ? 'en-US' : 'bn-BD',
    ...(preferredVoice ? { voice: preferredVoice } : {}),
    rate: 0.96,
    pitch: 1.0,
    onDone: () => callbacks?.onFinish?.(),
    onStopped: () => callbacks?.onFinish?.(),
    onError: () => callbacks?.onError?.(),
  });
}

let activePlaybackGen = 0;
let activeWebAudio: HTMLAudioElement | null = null;
let activeWebObjectUrl: string | null = null;
let activeNativePlayer: AudioPlayer | null = null;

const clientAudioCache = new Map<
  string,
  { readonly audioBase64: string; readonly mimeType: string }
>();

function cleanupActiveAudio(): void {
  if (activeWebBufferSource) {
    try {
      activeWebBufferSource.onended = null;
      activeWebBufferSource.stop();
      activeWebBufferSource.disconnect();
    } catch {
      // ignore cleanup error
    }
    activeWebBufferSource = null;
  }
  if (activeWebAudio) {
    activeWebAudio.onended = null;
    activeWebAudio.onerror = null;
    activeWebAudio.pause();
    activeWebAudio.src = '';
    activeWebAudio = null;
  }
  if (activeWebObjectUrl && typeof URL !== 'undefined') {
    URL.revokeObjectURL(activeWebObjectUrl);
    activeWebObjectUrl = null;
  }
  if (activeNativePlayer) {
    try {
      activeNativePlayer.pause();
      activeNativePlayer.remove();
    } catch {
      // ignore cleanup error
    }
    activeNativePlayer = null;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function stopVoiceReply(): void {
  activePlaybackGen += 1;
  cleanupActiveAudio();
  void Speech.stop();
}

export async function speakNaturalVoiceReply(params: {
  readonly text: string;
  readonly spokenText?: string;
  readonly locale: AppLocale;
  readonly useNeuralVoice: boolean;
  readonly onPlayingStart?: () => void;
  readonly onQuotaExhausted?: () => void;
  readonly onFinish?: () => void;
  readonly onError?: () => void;
}): Promise<void> {
  stopVoiceReply();
  const gen = activePlaybackGen;
  const cleanSpoken = formatClientTextForSpeech(
    params.spokenText || params.text,
    params.locale
  );
  if (!cleanSpoken) {
    params.onFinish?.();
    return;
  }

  const fallbackOsSpeech = () => {
    if (gen !== activePlaybackGen) return;
    params.onPlayingStart?.();
    speakVoiceReply(cleanSpoken, params.locale, {
      onFinish: () => {
        if (gen === activePlaybackGen) {
          params.onFinish?.();
        }
      },
      onError: () => {
        if (gen === activePlaybackGen) {
          params.onError?.();
        }
      },
    });
  };

  const hasSession =
    Boolean(tokenStorage.getAccessToken()) ||
    Boolean(await tokenStorage.getRefreshToken());
  if (!params.useNeuralVoice || !hasSession) {
    fallbackOsSpeech();
    return;
  }

  try {
    const cacheKey = `${params.locale}:${cleanSpoken}`;
    let audioPayload = clientAudioCache.get(cacheKey);
    if (!audioPayload) {
      const synthesized = await voiceRepository.synthesizeSpeech({
        text: cleanSpoken,
        locale: params.locale,
      });
      if (gen !== activePlaybackGen) return;
      if (synthesized.quotaExhausted && !synthesized.audioBase64) {
        params.onQuotaExhausted?.();
      }
      if (synthesized.audioBase64 && synthesized.mimeType) {
        audioPayload = {
          audioBase64: synthesized.audioBase64,
          mimeType: synthesized.mimeType,
        };
        if (clientAudioCache.size >= 30) {
          const oldest = clientAudioCache.keys().next().value;
          if (oldest) clientAudioCache.delete(oldest);
        }
        clientAudioCache.set(cacheKey, audioPayload);
      }
    }

    if (!audioPayload || gen !== activePlaybackGen) {
      fallbackOsSpeech();
      return;
    }

    if (Platform.OS === 'web') {
      const bytes = base64ToUint8Array(audioPayload.audioBase64);
      const webCtx = getOrCreateWebAudioCtx();
      if (webCtx) {
        try {
          if (webCtx.state === 'suspended') {
            await webCtx.resume();
          }
          const copyBuffer = bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength
          ) as ArrayBuffer;
          const decoded = await webCtx.decodeAudioData(copyBuffer);
          if (gen !== activePlaybackGen) return;
          const source = webCtx.createBufferSource();
          source.buffer = decoded;
          source.connect(webCtx.destination);
          activeWebBufferSource = source;
          source.onended = () => {
            if (gen !== activePlaybackGen) return;
            cleanupActiveAudio();
            params.onFinish?.();
          };
          params.onPlayingStart?.();
          source.start(0);
          return;
        } catch {
          // Fall through to HTMLAudioElement if decodeAudioData fails
        }
      }

      if (typeof Audio !== 'undefined') {
        const blob = new Blob([bytes.buffer as ArrayBuffer], {
          type: audioPayload.mimeType,
        });
        const objectUrl = URL.createObjectURL(blob);
        const audio = new Audio(objectUrl);
        activeWebAudio = audio;
        activeWebObjectUrl = objectUrl;

        audio.onended = () => {
          if (gen !== activePlaybackGen) return;
          cleanupActiveAudio();
          params.onFinish?.();
        };
        audio.onerror = () => {
          cleanupActiveAudio();
          fallbackOsSpeech();
        };

        params.onPlayingStart?.();
        await audio.play();
        return;
      }
    }

    const player = createAudioPlayer({
      uri: `data:${audioPayload.mimeType};base64,${audioPayload.audioBase64}`,
    });
    activeNativePlayer = player;
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (gen !== activePlaybackGen) {
        sub.remove();
        return;
      }
      if (status.didJustFinish) {
        sub.remove();
        cleanupActiveAudio();
        params.onFinish?.();
      }
    });
    params.onPlayingStart?.();
    player.play();
  } catch {
    cleanupActiveAudio();
    fallbackOsSpeech();
  }
}

function inferMimeFromUri(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.webm')) return 'audio/webm';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.mp4')) return 'audio/mp4';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  return Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4';
}

export async function readAudioUriAsBase64(uri: string): Promise<{
  readonly audioBase64: string;
  readonly mimeType: string;
}> {
  const response = await fetch(uri);
  const blob = await response.blob();
  const mimeType =
    blob.type && blob.type.startsWith('audio/')
      ? (blob.type.split(';')[0]?.trim().toLowerCase() ?? inferMimeFromUri(uri))
      : inferMimeFromUri(uri);

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio recording'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read audio recording'));
    };
    reader.readAsDataURL(blob);
  });

  const commaIdx = dataUrl.indexOf('base64,');
  const audioBase64 =
    commaIdx !== -1 ? dataUrl.slice(commaIdx + 'base64,'.length) : dataUrl;

  return { audioBase64, mimeType };
}
