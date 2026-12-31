import { voiceRepository } from '@/features/voice-assistant/repository/voiceRepository';
import {
  detectVoiceConfirmOrCancel,
  executeVoicePendingAction,
  processAudioVoiceCommand,
  processBanglaVoiceCommand,
} from '@/features/voice-assistant/utils/voiceCommandEngine';
import {
  formatClientTextForSpeech,
  speakVoiceReply,
  stopVoiceReply,
  warmUpSpeechVoices,
} from '@/features/voice-assistant/utils/voiceSpeech';
import { tokenStorage } from '@/lib/api/tokenStorage';
import { useSessionStore } from '@/lib/stores/session.store';
import * as Speech from 'expo-speech';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

describe('Real Voice Assistant Backend Integration & Speech Engine', () => {
  const originalFetch = globalThis.fetch;
  const shopId = '11111111-1111-4111-8111-111111111111';
  const userId = '10000000-0000-4000-8000-000000000001';

  beforeEach(async () => {
    await tokenStorage.setTokens({
      accessToken: 'valid_access_token',
      refreshToken: 'valid_refresh_token_12345678901234567890',
    });
    useSessionStore.getState().setSession(userId, shopId);
  });

  afterEach(async () => {
    globalThis.fetch = originalFetch;
    await tokenStorage.clearAll();
    useSessionStore.getState().clearSession();
    jest.restoreAllMocks();
  });

  it('fetches capabilities and interprets text & audio commands via live API', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/voice/capabilities')) {
        return jsonResponse({
          success: true,
          data: {
            voiceAssistantEnabled: true,
            aiSpeechEnabled: true,
            model: 'gemini-2.5-flash',
            supportedIntents: ['today_summary', 'create_expense', 'collect_due'],
          },
          requestId: 'req-cap',
        });
      }
      if (url.endsWith('/api/v1/voice/interpret') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        if (body.audioBase64) {
          expect(body.mimeType).toBe('audio/webm');
          return jsonResponse({
            success: true,
            data: {
              intent: 'collect_due',
              recognizedText: 'বারেক থেকে ৫০০ টাকা বাকি আদায়',
              replyText: 'কাস্টমার "হাজী আব্দুল বারেক" থেকে ৳ ৫০০.০০ (নগদ ক্যাশ) বাকি আদায় খাতায় তুলতে চান?',
              source: 'gemini',
              pendingAction: {
                kind: 'collect_due',
                customerId: 'cust-1',
                customerName: 'হাজী আব্দুল বারেক',
                currentDuePaisa: 120000,
                amountPaisa: 50000,
                method: 'cash',
                summaryText: 'হাজী আব্দুল বারেক — বাকি আদায় ৳ ৫০০.০০ (নগদ ক্যাশ)',
              },
            },
            requestId: 'req-va',
          });
        }

        return jsonResponse({
          success: true,
          data: {
            intent: 'today_summary',
            recognizedText: 'আজকের বিক্রি কত?',
            replyText: 'আজ ৩ টি চালানে মোট বিক্রি ৳ ৫,৩১০.০০ এবং নিট লাভ ৳ ৩২৬.০০।',
            source: 'rule',
            pendingAction: null,
          },
          requestId: 'req-vt',
        });
      }
      if (url.endsWith('/api/v1/voice/execute') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body).toEqual({
          kind: 'collect_due',
          customerId: 'cust-1',
          amountPaisa: 50000,
          method: 'cash',
        });
        return jsonResponse(
          {
            success: true,
            data: { executed: true, kind: 'collect_due', entityId: 'pay-v-1' },
            requestId: 'req-vex',
          },
          201
        );
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const caps = await voiceRepository.getCapabilities();
    expect(caps.aiSpeechEnabled).toBe(true);
    expect(caps.model).toBe('gemini-2.5-flash');

    const textRes = await processBanglaVoiceCommand('আজকের বিক্রি কত?', shopId, 'bn');
    expect(textRes.intent).toBe('today_summary');
    expect(textRes.replyText).toContain('৫,৩১০.০০');

    const audioRes = await processAudioVoiceCommand({
      audioBase64: 'SGVsbG8=',
      mimeType: 'audio/webm',
      locale: 'bn',
    });
    expect(audioRes.source).toBe('gemini');
    expect(audioRes.pendingAction?.kind).toBe('collect_due');

    const executedId = await executeVoicePendingAction(
      shopId,
      userId,
      audioRes.pendingAction!
    );
    expect(executedId).toBe('pay-v-1');
  });

  it('invokes expo-speech cleanly for Bengali and English voice output', () => {
    speakVoiceReply('আজকের বিক্রি ৫,৩১০ টাকা', 'bn');
    expect(Speech.stop).toHaveBeenCalled();
    expect(Speech.speak).toHaveBeenCalledWith(
      'আজকের বিক্রি ৫৩১০ টাকা',
      expect.objectContaining({ language: 'bn-BD' })
    );

    stopVoiceReply();
    expect(Speech.stop).toHaveBeenCalledTimes(2);
  });

  it('detects voice confirm/cancel phrases, formats natural Bengali currency, and calls /voice/speak', async () => {
    expect(detectVoiceConfirmOrCancel('হ্যাঁ লিখে রাখো')).toBe('confirm');
    expect(detectVoiceConfirmOrCancel('না বাদ দাও')).toBe('cancel');
    expect(detectVoiceConfirmOrCancel('নাস্তা ২০০ টাকা লিখ')).toBeNull();

    expect(
      formatClientTextForSpeech(
        'আজকের মোট বিক্রি ৳ ৫,৩১০.০০, নগদ ১২,৮৮৫.০০ টাকা এবং লাভ ১২.৫%',
        'bn'
      )
    ).toBe('আজকের মোট বিক্রি ৫৩১০ টাকা, নগদ ১২৮৮৫ টাকা এবং লাভ ১২.৫ শতাংশ');

    globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/voice/speak') && init?.method === 'POST') {
        return jsonResponse({
          success: true,
          data: {
            audioBase64: 'UklGRg==',
            mimeType: 'audio/wav',
            spokenText: 'আজ মোট বিক্রি ৫৩১০ টাকা',
            model: 'gemini-3.8-flash-lite-tts',
          },
          requestId: 'req-spk',
        });
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-z' });
    });

    const tts = await voiceRepository.synthesizeSpeech({
      text: 'আজকের মোট বিক্রি ৳ ৫,৩১০.০০',
      locale: 'bn',
    });
    expect(tts.mimeType).toBe('audio/wav');
    expect(tts.audioBase64).toBe('UklGRg==');

    (Speech.getAvailableVoicesAsync as jest.Mock).mockResolvedValueOnce([
      { identifier: 'bn-in-robot', name: 'Basic Bangla', language: 'bn-IN', quality: 'Default' },
      { identifier: 'bn-bd-nabanita', name: 'Microsoft Nabanita Online (Natural)', language: 'bn-BD', quality: 'Enhanced' },
    ]);
    await warmUpSpeechVoices();
    speakVoiceReply('আজকের বিক্রি ৳ ৫০০.০০', 'bn');
    expect(Speech.speak).toHaveBeenCalledWith(
      'আজকের বিক্রি ৫০০ টাকা',
      expect.objectContaining({
        language: 'bn-BD',
        voice: 'bn-bd-nabanita',
      })
    );
  });
});
