import { useEffect, useState } from 'react';
import { openaiKeyStorage } from '@/utils/storage';

type StatusState = {
  kind: 'idle' | 'saving' | 'success' | 'error';
  message: string;
};

export default function App() {
  const [apiKey, setApiKey] = useState('');
  const [savedKey, setSavedKey] = useState('');

  useEffect(() => {
    void openaiKeyStorage.getValue().then((value) => {
      if (value) {
        setApiKey(value);
        setSavedKey(value);
      }
    });
  }, []);

  const saveKey = async () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      return;
    }

    try {
      await openaiKeyStorage.setValue(trimmedKey);
      setSavedKey(trimmedKey);
    } catch (error) {
      console.error(error);
    }
  };

  const isSaved = savedKey.length > 0 && apiKey.trim() === savedKey;

  return (
    <main className="options-shell">
      <section className="panel">
        <div className="hero">
          <div className="brand-mark" aria-hidden="true">
            <img src="/icon/128.png" alt="" />
          </div>
          <div className="hero-copy">
            <div>
              <p className="eyebrow">Corrector</p>
            </div>
          </div>
        </div>

        <label className="field">
          <span>Groq API key</span>
          <input
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder="sk-..."
            spellCheck={false}
            autoComplete="off"
            
          />
        </label>

        <div className="actions">
          <button className={isSaved ? 'saved' : ''} type="button" onClick={() => void saveKey()}>
            {isSaved ? 'Saved' : 'Save key'}
          </button>
        </div>
      </section>
    </main>
  );
}