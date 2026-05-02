import { useEffect, useRef, useState } from 'react';
import { REWRITE_PROMPTS, type RewriteMode } from '@/utils/openai';
import { extensionEnabledStorage, popupDraftStorage } from '@/utils/storage';
import './App.css';

const MODES: Array<{ value: RewriteMode; label: string }> = [
  { value: 'fix', label: 'Fix' },
  { value: 'professional', label: 'Professional' },
  { value: 'formal', label: 'Formal' },
];

function App() {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [mode, setMode] = useState<RewriteMode>('fix');
  const [isLoading, setIsLoading] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    void extensionEnabledStorage.getValue().then(setIsEnabled);
    // Load saved draft if present
    void popupDraftStorage.getValue().then((v) => {
      if (v) setInputText(v);
    });

    const onMessage = (message: unknown) => {
      if (typeof message === 'object' && message !== null && (message as any).type === 'sentenfix:rewrite-result') {
        const m = message as { type: 'sentenfix:rewrite-result'; text: string };
        setOutputText(String(m.text));
      }
    };

    try {
      browser.runtime.onMessage.addListener(onMessage as any);
    } catch (e) {
      // some environments may not support runtime.onMessage here; ignore safely
    }

    return () => {
      try {
        browser.runtime.onMessage.removeListener(onMessage as any);
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleExtension = async () => {
    const newState = !isEnabled;
    setIsEnabled(newState);
    await extensionEnabledStorage.setValue(newState);
  };

  
  
  const rewriteText = async () => {
    const trimmedInput = inputText.trim();
    if (!trimmedInput) {
      return;
    } 
    debugger

    setIsLoading(true);

    try {
      const response = await browser.runtime.sendMessage({
        type: 'sentenfix:rewrite-selection',
        mode,
        text: trimmedInput,
      });

      // Background returns the rewritten text as the sendMessage response
      if (typeof response === 'string') {
        setOutputText(response);
      } else if (typeof response === 'object' && response !== null && (response as any).type === 'sentenfix:rewrite-result') {
        setOutputText(String((response as any).text));
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  };

  const copyOutput = async () => {
    if (!outputText) {
      return;
    }

    await navigator.clipboard.writeText(outputText);
  };

  return (
    <main className="popup-shell">
      <section className="hero">
        <div className="brand-mark" aria-hidden="true">
          <img src="/icon/128.png" alt="" />
        </div>
        <div className="hero-content">
          <div className="hero-topline">
            <div>
              <p className="eyebrow">Corrector</p>
              <h1>Rewrite text </h1>
            </div>
            <label className="switch" title={isEnabled ? 'Disable extension' : 'Enable extension'}>
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={() => void toggleExtension()}
                aria-label={isEnabled ? 'Disable extension' : 'Enable extension'}
              />
              <span className="slider"></span>
            </label>
          </div>
        </div>
      </section>

      <label className="field">
        <span>Text to rewrite</span>
        <textarea
          ref={inputRef}
          value={inputText}
          onChange={(event) => {
            const v = event.target.value;
            setInputText(v);
            void popupDraftStorage.setValue(v);
          }}
          onFocus={(event) => event.currentTarget.select()}
          placeholder="Paste the text you want to clean up, professionalize, or formalize..."
          rows={5}
        />
      </label>

      <section className="controls">
        <label className="field compact">
          <span>Mode</span>
          <select value={mode} onChange={(event) => setMode(event.target.value as RewriteMode)}>
            {MODES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button className="primary" type="button" onClick={() => void rewriteText()} disabled={isLoading}>
          {isLoading ? 'Rewriting...' : 'Rewrite'}
        </button>
      </section>

      <section className="output-card">
        <div className="output-header">
          <span>Output</span>
          <button className="ghost" type="button" onClick={() => void copyOutput()}>
            Copy
          </button>
        </div>
        <textarea
          value={outputText}
          readOnly
          placeholder="Your rewritten text will appear here."
          rows={8}
        />
      </section>
      <section className="settings-section">
        <button className="link-button" type="button" onClick={() => browser.runtime.openOptionsPage()}>
          Open settings to update the API key
        </button>
      </section>
    </main>
  );
}

export default App;
