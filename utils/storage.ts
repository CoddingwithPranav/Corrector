import { storage } from 'wxt/utils/storage';

export const openaiKeyStorage = storage.defineItem<string>('local:openai_key', {
  defaultValue: '',
});

export const extensionEnabledStorage = storage.defineItem<boolean>('local:extension_enabled', {
  defaultValue: true,
});

export const popupDraftStorage = storage.defineItem<string>('local:popup_draft', {
  defaultValue: '',
});