type RewriteMode = 'fix' | 'professional' | 'formal';

type RangeSelectionState = {
  range: Range;
  text: string;
};

type InputSelectionState = {
  element: HTMLInputElement | HTMLTextAreaElement;
  start: number;
  end: number;
  text: string;
};

type SelectionState = RangeSelectionState | InputSelectionState;

type ContextRewriteMessage = {
  type: 'corrector:context-rewrite';
  mode: RewriteMode;
};

type RewriteResultMessage = {
  type: 'corrector:rewrite-result';
  text: string;
};

type ContentMessage = ContextRewriteMessage | RewriteResultMessage;

let pendingSelection: SelectionState | null = null;

function isContextRewriteMessage(message: unknown): message is ContextRewriteMessage {
  if (typeof message !== 'object' || message === null) {
    return false;
  }

  const candidate = message as Partial<ContextRewriteMessage>;
  return (
    candidate.type === 'corrector:context-rewrite' &&
    (candidate.mode === 'fix' || candidate.mode === 'professional' || candidate.mode === 'formal')
  );
}

function readSelection(): SelectionState | null {
  const activeElement = document.activeElement;
  if (activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement) {
    const start = activeElement.selectionStart;
    const end = activeElement.selectionEnd;

    if (start === null || end === null || start === end) {
      return null;
    }

    const text = activeElement.value.slice(start, end);
    if (!text.trim()) {
      return null;
    }

    return {
      element: activeElement,
      start,
      end,
      text,
    };
  }

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (range.collapsed) {
    console.log('⚠️ Selection range is collapsed, skipping');
    return null;
  }

  const text = selection.toString();
  if (!text.trim()) {
    return null;
  }

  return {
    range: range.cloneRange(),
    text,
  };
}

function replaceSelection(selectionState: SelectionState, text: string) {
  if ('element' in selectionState) {
    const { element, start, end } = selectionState;
    element.setRangeText(text, start, end, 'end');
    element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }

  try {
    const nextRange = selectionState.range.cloneRange();
    nextRange.deleteContents();

    const insertedTextNode = document.createTextNode(text);
    nextRange.insertNode(insertedTextNode);

    const selection = window.getSelection();
    if (!selection) {
      return;
    }

    const cursorRange = document.createRange();
    cursorRange.setStartAfter(insertedTextNode);
    cursorRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(cursorRange);

    const parentElement = nextRange.commonAncestorContainer.parentElement || nextRange.commonAncestorContainer;
    if (parentElement && 'dispatchEvent' in parentElement) {
      parentElement.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      parentElement.dispatchEvent(new Event('change', { bubbles: true }));
    }
  } catch (error) {
    console.error('❌ Error during range replacement:', error);
    throw error;
  }
}

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: true,
  matchAboutBlank: true,
  async main(_ctx) {
    console.log('✓ Corrector content script loaded');
    
    browser.runtime.onMessage.addListener((message: ContentMessage) => {
      console.log('📨 Content script received message:', message);
      
      if (!isContextRewriteMessage(message)) {
        if (message.type === 'corrector:rewrite-result') {
          if (!pendingSelection) {
            console.log('❌ No pending selection to replace');
            return;
          }

          console.log('✓ Received rewritten text:', message.text);
          replaceSelection(pendingSelection, message.text);
          pendingSelection = null;
          return;
        }

        console.log('❌ Message does not match a known content script message');
        return;
      }

      console.log('✓ Valid context rewrite message, processing selection...');

      const selection = readSelection();
      if (!selection) {
        console.log('❌ No selection found');
        return;
      }

      pendingSelection = selection;

      console.log('✓ Selection found:', selection.text);
      console.log('📤 Sending rewrite request to background...');

      void browser.runtime.sendMessage({
        type: 'corrector:rewrite-selection',
        mode: message.mode,
        text: selection.text,
      }).catch((error: unknown) => {
        const messageText = error instanceof Error ? error.message : 'Failed to rewrite selection.';
        console.error('Error:', messageText);
        window.alert(messageText);
        pendingSelection = null;
      });
    });
  },
});