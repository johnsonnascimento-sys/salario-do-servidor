import { supabase, supabasePublicUrl } from '../lib/supabase';
import {
  resolveTrustedPixQrUrl,
  validatePixKey,
  validatePixQrFile,
} from './pixValidation';

export interface SiteSetting {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

const PIX_QR_BUCKET = 'assets';

export async function getSetting(key: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .single();

  if (error) {
    console.error('Erro ao buscar configuração:', error);
    return null;
  }

  return data?.value || null;
}

export async function updateSetting(key: string, value: string): Promise<boolean> {
  const { error } = await supabase
    .from('site_settings')
    .upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );

  if (error) {
    console.error('Erro ao atualizar configuração:', error);
    return false;
  }

  return true;
}

export async function getPixKey(): Promise<string | null> {
  const rawPixKey = await getSetting('pix_key');
  return validatePixKey(rawPixKey);
}

export async function updatePixKey(pixKey: string): Promise<boolean> {
  const validPixKey = validatePixKey(pixKey);
  if (!validPixKey) {
    console.error('Chave Pix inválida para atualização.');
    return false;
  }
  return updateSetting('pix_key', validPixKey);
}

export async function getPixQrCode(): Promise<string | null> {
  const qrCodeValue = await getSetting('pix_qrcode_url');
  return resolveTrustedPixQrUrl(qrCodeValue, supabasePublicUrl);
}

function createVersionSuffix(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

export async function uploadPixQrCode(file: File): Promise<string | null> {
  const validation = validatePixQrFile(file);
  if (!validation.valid) {
    console.error('Arquivo de QR Code rejeitado:', validation.reason);
    return null;
  }

  const fileName = `pix-qrcode-${Date.now()}-${createVersionSuffix()}.${validation.ext}`;
  const filePath = `qrcodes/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(PIX_QR_BUCKET)
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    console.error('Erro no upload:', uploadError);
    return null;
  }

  const { data } = supabase.storage
    .from(PIX_QR_BUCKET)
    .getPublicUrl(filePath);

  const trustedUrl = resolveTrustedPixQrUrl(data?.publicUrl, supabasePublicUrl);
  if (!trustedUrl) {
    await supabase.storage.from(PIX_QR_BUCKET).remove([filePath]);
    return null;
  }

  const settingUpdated = await updateSetting('pix_qrcode_url', trustedUrl);
  if (!settingUpdated) {
    await supabase.storage.from(PIX_QR_BUCKET).remove([filePath]);
    return null;
  }

  return trustedUrl;
}
