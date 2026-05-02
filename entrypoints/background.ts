import { openaiKeyStorage } from '@/utils/storage';
import { rewriteWithGroq, verifyGroqKey } from '@/utils/openai';

export default defineBackground(() => {
  type RewriteRequest = {
    type: 'corrector:rewrite-selection';
    mode: 'fix' | 'professional' | 'formal';
    text: string;
  };

  type RewriteResultMessage = {
    type: 'corrector:rewrite-result';
    text: string;
  };

  type VerifyRequest = {
    type: 'corrector:verify-openai-key';
  };

  type ExtensionRequest = RewriteRequest | VerifyRequest;

  const isRewriteRequest = (value: unknown): value is RewriteRequest => {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const request = value as Partial<RewriteRequest>;
    return (
      request.type === 'corrector:rewrite-selection' &&
      typeof request.text === 'string' &&
      (request.mode === 'fix' || request.mode === 'professional' || request.mode === 'formal')
    );
  };

  const isVerifyRequest = (value: unknown): value is VerifyRequest => {
    return typeof value === 'object' && value !== null && (value as Partial<VerifyRequest>).type === 'corrector:verify-openai-key';
  };

  type ContextMode = RewriteRequest['mode'];

  const contextMenuModes: Record<string, ContextMode> = {
    'corrector-fix': 'fix',
    'corrector-professional': 'professional',
    'corrector-formal': 'formal',
  };

  const createContextMenus = async () => {
    await browser?.contextMenus?.removeAll();
    if(!browser?.contextMenus) {
      console.warn('Context menus API is not available in this browser.');
      return;
    }

    browser.contextMenus.create({
      id: 'corrector-root',
      title: 'Corrector',
      contexts: ['selection'],
    });

    browser.contextMenus.create({
      id: 'corrector-fix',
      parentId: 'corrector-root',
      title: 'Fix',
      contexts: ['selection'],
    });

    browser.contextMenus.create({
      id: 'corrector-professional',
      parentId: 'corrector-root',
      title: 'Professional',
      contexts: ['selection'],
    });

    browser.contextMenus.create({
      id: 'corrector-formal',
      parentId: 'corrector-root',
      title: 'Formal',
      contexts: ['selection'],
    });
  };

  void createContextMenus();

  browser.runtime.onInstalled.addListener(() => {
    void createContextMenus();
  });

  browser.contextMenus?.onClicked.addListener((info, tab) => {
    if (!tab?.id) {
      console.log('❌ No tab ID found');
      return;
    }
    console.log('✓ Context menu clicked, tab ID:', tab.id);
    console.log('  Menu item ID:', info.menuItemId);

    const mode = contextMenuModes[String(info.menuItemId)];
    if (!mode) {
      console.log('❌ Invalid menu item ID:', info.menuItemId);
      return;
    }

    console.log('📤 Sending message to content script with mode:', mode);
    const sendOptions = typeof info.frameId === 'number' ? { frameId: info.frameId } : undefined;
    void browser.tabs.sendMessage(tab.id, {
      type: 'corrector:context-rewrite',
      mode,
    }, sendOptions);
  });

  browser.runtime.onMessage.addListener((message: ExtensionRequest, sender) => {
    console.log('📨 Background received message:', message);
    
    if (isRewriteRequest(message)) {
      console.log('✓ Processing rewrite request...');
      return openaiKeyStorage.getValue().then((apiKey) => {
        if (!apiKey) {
          throw new Error('Save your Groq API key in the options page first.');
        }

        return rewriteWithGroq({
          apiKey,
          text: message.text,
          mode: message.mode,
        }).then((rewrittenText) => {
          console.log('✓ Groq returned text:', rewrittenText);
          const resultMessage: RewriteResultMessage = {
            type: 'corrector:rewrite-result',
            text: rewrittenText,
          };

          if (sender.tab?.id) {
            void browser.tabs.sendMessage(sender.tab.id, resultMessage);
          } else {
            // No originating tab (e.g. popup called sendMessage). Broadcast
            // the result to all extension contexts so listeners (popup) receive it.
            void browser.runtime.sendMessage(resultMessage);
          }

          return rewrittenText;
        });
      });
    }

    if (isVerifyRequest(message)) {
      console.log('✓ Processing verify request...');
      return openaiKeyStorage.getValue().then((apiKey) => {
        if (!apiKey) {
          throw new Error('Save your Groq API key in the options page first.');
        }

        return verifyGroqKey(apiKey).then(() => ({ ok: true }));
      });
    }

    console.log('❌ Unknown message type');
    return undefined;
  });
});
