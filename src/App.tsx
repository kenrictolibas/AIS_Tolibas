import { useEffect, useState } from 'react';
import { AuditForm } from './components/AuditForm';
import { Header } from './components/Header';
import { InfoSection } from './components/InfoSection';
import { ResultsPanel } from './components/ResultsPanel';
import { type AuditStep, StepProgress } from './components/StepProgress';
import {
  type AuditResult,
  type HouseholdProfile,
  type SavedChecklist,
} from './types/andambag';
import { type ProcessedImage } from './utils/imageProcessor';

const STORAGE_KEY = 'andambag_last_checklist_v1';
const THEME_STORAGE_KEY = 'andambag_theme';

function getInitialDarkTheme(): boolean {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
  } catch {
    // Ignore storage read errors
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkTheme);
  const [profile, setProfile] = useState<HouseholdProfile>('Solo / Boarding House');
  const [infant, setInfant] = useState(false);
  const [elderlyMeds, setElderlyMeds] = useState(false);
  const [pets, setPets] = useState(false);
  const [notes, setNotes] = useState('');

  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveStreamText, setLiveStreamText] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

  const [result, setResult] = useState<AuditResult | null>(null);
  const [answeredModel, setAnsweredModel] = useState<string | null>(null);
  const [confirmedIndices, setConfirmedIndices] = useState<number[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [loadedFromStorageAt, setLoadedFromStorageAt] = useState<string | null>(null);
  const [focusedStep, setFocusedStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem(THEME_STORAGE_KEY)) {
          setIsDark(e.matches);
        }
      } catch {
        setIsDark(e.matches);
      }
    };
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, []);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedChecklist;
      if (parsed && parsed.result && Array.isArray(parsed.result.items)) {
        setResult(parsed.result);
        setAnsweredModel(typeof parsed.answeredModel === 'string' ? parsed.answeredModel : null);
        setConfirmedIndices(Array.isArray(parsed.confirmedIndices) ? parsed.confirmedIndices : []);
        setLoadedFromStorageAt(parsed.savedAt || null);
        if (
          parsed.profile === 'Solo / Boarding House' ||
          parsed.profile === 'Family / Household'
        ) {
          setProfile(parsed.profile);
        }
        setInfant(Boolean(parsed.infant));
        setElderlyMeds(Boolean(parsed.elderlyMeds));
        setPets(Boolean(parsed.pets));
        if (typeof parsed.notes === 'string') {
          setNotes(parsed.notes.slice(0, 300));
        }
      }
    } catch {
      // Ignore malformed localStorage data
    }
  }, []);

  const handleProfileChange = (next: HouseholdProfile) => {
    setProfile(next);
    if (next === 'Solo / Boarding House') {
      setInfant(false);
      setElderlyMeds(false);
      setPets(false);
    }
  };

  const handleToggleConfirm = (index: number) => {
    setJustSaved(false);
    setConfirmedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleSaveChecklist = () => {
    if (!result) return;
    const savedAt = new Date().toISOString();
    const payload: SavedChecklist = {
      result,
      confirmedIndices,
      savedAt,
      answeredModel: answeredModel ?? undefined,
      profile,
      infant,
      elderlyMeds,
      pets,
      notes,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setJustSaved(true);
      setLoadedFromStorageAt(savedAt);
    } catch {
      setApiError('Unable to save checklist to browser storage.');
    }
  };

  const handleNewCheck = () => {
    setResult(null);
    setAnsweredModel(null);
    setConfirmedIndices([]);
    setLiveStreamText('');
    setApiError(null);
    setValidationError(null);
    setProcessedImage(null);
    setJustSaved(false);
    setLoadedFromStorageAt(null);
    setFocusedStep(1);
  };

  const handleImageProcessed = (img: ProcessedImage | null) => {
    setProcessedImage(img);
    if (img !== null) {
      setResult(null);
      setAnsweredModel(null);
      setConfirmedIndices([]);
      setLiveStreamText('');
      setApiError(null);
      setJustSaved(false);
      setLoadedFromStorageAt(null);
    }
  };

  const handleReplacePhoto = () => {
    setFocusedStep(3);
    const input = document.getElementById('gobag-photo-input') as HTMLInputElement | null;
    input?.click();
  };

  const handleSelectStep = (step: 1 | 2 | 3) => {
    setFocusedStep(step);
    const idMap: Record<1 | 2 | 3, string> = {
      1: 'step-household',
      2: 'step-notes',
      3: 'step-photo',
    };
    const el = document.getElementById(idMap[step]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (step === 2) {
      document.getElementById('household-notes')?.focus();
    }
  };

  const currentStep: AuditStep =
    isAnalyzing || result !== null || apiError !== null
      ? 4
      : processedImage !== null
        ? 3
        : focusedStep;

  const handleAnalyze = async () => {
    if (!processedImage) {
      setValidationError('Please upload a photo of your go-bag contents before checking.');
      return;
    }

    setValidationError(null);
    setApiError(null);
    setResult(null);
    setAnsweredModel(null);
    setConfirmedIndices([]);
    setLiveStreamText('');
    setJustSaved(false);
    setLoadedFromStorageAt(null);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: processedImage.base64,
          mimeType: processedImage.mimeType,
          profile,
          infant: profile === 'Family / Household' ? infant : false,
          elderlyMeds: profile === 'Family / Household' ? elderlyMeds : false,
          pets: profile === 'Family / Household' ? pets : false,
          notes: notes.trim(),
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok) {
        let errMessage =
          response.status === 502 || response.status === 503 || response.status === 504
            ? `Service unavailable (${response.status}): The server is temporarily busy or timed out.`
            : 'Unable to check your go bag right now. Please try again.';
        if (contentType.includes('application/json')) {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) errMessage = errJson.error;
        } else {
          const text = await response.text();
          if (text) errMessage = text;
        }
        setApiError(errMessage);
        return;
      }

      if (!response.body) {
        setApiError('No response stream received from server.');
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let accumulatedJson = '';
      let streamError: string | null = null;
      let streamModel: string | null = null;

      const processSseEvents = (blocks: string[]) => {
        for (const eventBlock of blocks) {
          const lines = eventBlock.split(/\r?\n/);
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const jsonPayload = line.slice(6).trim();
            if (!jsonPayload) continue;
            try {
              const parsedEvent = JSON.parse(jsonPayload) as {
                chunk?: string;
                error?: string;
                retryStatus?: string;
                reset?: boolean;
                done?: boolean;
                model?: string;
              };
              if (parsedEvent.reset) {
                accumulatedJson = '';
                streamError = null;
                setLiveStreamText(parsedEvent.retryStatus || '');
              } else if (parsedEvent.retryStatus) {
                setLiveStreamText(parsedEvent.retryStatus);
              } else if (parsedEvent.error) {
                streamError = parsedEvent.error;
              } else if (typeof parsedEvent.chunk === 'string') {
                accumulatedJson += parsedEvent.chunk;
                setLiveStreamText(accumulatedJson);
              }
              if (parsedEvent.done && typeof parsedEvent.model === 'string') {
                streamModel = parsedEvent.model;
              }
            } catch {
              // Ignore malformed partial SSE line
            }
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const events = sseBuffer.split(/\r?\n\r?\n/);
        sseBuffer = events.pop() ?? '';
        processSseEvents(events);
      }

      sseBuffer += decoder.decode();
      if (sseBuffer.trim().length > 0) {
        processSseEvents(sseBuffer.split(/\r?\n\r?\n/));
      }

      if (streamError) {
        setApiError(streamError);
        return;
      }

      const trimmed = accumulatedJson.trim();
      if (!trimmed) {
        setApiError(
          'Stream closed before receiving any audit text or error details. Please try again.'
        );
        return;
      }

      try {
        const parsedResult = JSON.parse(trimmed) as AuditResult;
        setResult(parsedResult);
        setAnsweredModel(streamModel);
      } catch {
        setApiError(
          'The response could not be parsed cleanly. Please try checking the photo again.'
        );
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : 'fetch failed';
      setApiError(`Service unavailable (503): Network error (${detail}). Please check your connection.`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 print:block print:min-h-0 print:bg-white print:text-slate-900">
      <div className="print:hidden">
        <Header isDark={isDark} onToggleTheme={handleToggleTheme} />
        <StepProgress
          currentStep={currentStep}
          hasPhoto={processedImage !== null}
          hasResults={result !== null}
          onSelectStep={handleSelectStep}
        />
      </div>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:py-8 print:max-w-none print:p-0">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start print:block">
          <div className="lg:sticky lg:top-6 lg:col-span-5 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:pr-1 print:hidden">
            <AuditForm
              profile={profile}
              onProfileChange={handleProfileChange}
              infant={infant}
              onInfantChange={setInfant}
              elderlyMeds={elderlyMeds}
              onElderlyMedsChange={setElderlyMeds}
              pets={pets}
              onPetsChange={setPets}
              notes={notes}
              onNotesChange={setNotes}
              processedImage={processedImage}
              onImageProcessed={handleImageProcessed}
              isAnalyzing={isAnalyzing}
              validationError={validationError}
              onValidationError={setValidationError}
              onStepFocus={setFocusedStep}
              onSubmit={handleAnalyze}
            />
          </div>

          <div className="lg:col-span-7 print:w-full">
            <ResultsPanel
              isAnalyzing={isAnalyzing}
              liveStreamText={liveStreamText}
              apiError={apiError}
              result={result}
              answeredModel={answeredModel}
              confirmedIndices={confirmedIndices}
              onToggleConfirm={handleToggleConfirm}
              onSaveChecklist={handleSaveChecklist}
              onRetry={() => void handleAnalyze()}
              canRetry={processedImage !== null}
              onReplacePhoto={handleReplacePhoto}
              onNewCheck={handleNewCheck}
              justSaved={justSaved}
              loadedFromStorageAt={loadedFromStorageAt}
            />
          </div>
        </div>

        <InfoSection />
      </main>

      <footer className="border-t border-slate-200 bg-white pb-24 dark:border-slate-800 dark:bg-slate-900 lg:pb-0 print:hidden">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-1.5 px-4 py-4 text-center text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 sm:text-left">
          <p className="font-medium text-slate-700 dark:text-slate-300">
            Developed by Kenric Tolibas, GE-FEL-AIS, University of San Carlos
          </p>
          <p>
            AndamBag checks what it can see in your photo. Always follow PAGASA and your
            barangay&apos;s official advisories.
          </p>
        </div>
      </footer>
    </div>
  );
}
