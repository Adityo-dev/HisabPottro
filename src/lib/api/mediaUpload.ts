import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { biText } from '@/lib/i18n';

import { httpClient } from './httpClient';

export interface SignedUploadParams {
  readonly uploadUrl: string;
  readonly apiKey: string;
  readonly cloudName: string;
  readonly timestamp: number;
  readonly folder: string;
  readonly allowedFormats: string;
  readonly transformation: string;
  readonly signature: string;
}

export interface UploadedMediaResult {
  readonly imageUrl: string;
  readonly imagePublicId: string;
}

export async function pickAndUploadImage(
  entity: 'products' | 'shops'
): Promise<UploadedMediaResult | null> {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      throw new Error(
        biText(
          'ছবি নির্বাচন করতে গ্যালারি অনুমতি প্রয়োজন',
          'Gallery permission is required to select an image'
        )
      );
    }
  }

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.85,
  });

  if (picked.canceled || !picked.assets || picked.assets.length === 0) {
    return null;
  }

  const asset = picked.assets[0]!;
  const sig = await httpClient.post<SignedUploadParams>(
    '/api/v1/media/upload-signature',
    { entity }
  );

  const formData = new FormData();
  if (Platform.OS === 'web') {
    const blobRes = await fetch(asset.uri);
    const blob = await blobRes.blob();
    formData.append('file', blob, asset.fileName ?? `${entity}.webp`);
  } else {
    const filePayload = {
      uri: asset.uri,
      name: asset.fileName ?? `${entity}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    };
    formData.append('file', filePayload as unknown as Blob);
  }

  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('folder', sig.folder);
  formData.append('allowed_formats', sig.allowedFormats);
  formData.append('transformation', sig.transformation);
  formData.append('signature', sig.signature);

  const uploadRes = await fetch(sig.uploadUrl, {
    method: 'POST',
    body: formData,
  });

  if (!uploadRes.ok) {
    throw new Error(
      biText(
        'ছবি ক্লাউডে আপলোড করা যায়নি — আবার চেষ্টা করুন',
        'Failed to upload image to Cloudinary'
      )
    );
  }

  const uploaded = (await uploadRes.json()) as {
    readonly secure_url?: string;
    readonly public_id?: string;
  };

  if (!uploaded.secure_url || !uploaded.public_id) {
    throw new Error(
      biText(
        'আপলোড রেসপন্স সঠিক নয়',
        'Invalid upload response from media server'
      )
    );
  }

  return {
    imageUrl: uploaded.secure_url,
    imagePublicId: uploaded.public_id,
  };
}

export async function deleteMediaAsset(publicId: string): Promise<void> {
  await httpClient.delete('/api/v1/media/asset', { publicId });
}
