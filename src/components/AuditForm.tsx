import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Baby,
  Camera,
  Check,
  FileText,
  HeartPulse,
  Home,
  Image as ImageIcon,
  Loader2,
  PawPrint,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import sampleGobagUrl from '../assets/images/sample_gobag_1796652448312.jpg';
import type { HouseholdProfile } from '../types/andambag';
import {
  type ProcessedImage,
  processImageForUpload,
  validateImageFile,
} from '../utils/imageProcessor';

interface AuditFormProps {
  profile: HouseholdProfile;
  onProfileChange: (profile: HouseholdProfile) => void;
  infant: boolean;
  onInfantChange: (val: boolean) => void;
  elderlyMeds: boolean;
  onElderlyMedsChange: (val: boolean) => void;
  pets: boolean;
  onPetsChange: (val: boolean) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  processedImage: ProcessedImage | null;
  onImageProcessed: (img: ProcessedImage | null) => void;
  isAnalyzing: boolean;
  validationError: string | null;
  onValidationError: (msg: string | null) => void;
  onStepFocus: (step: 1 | 2 | 3) => void;
  onSubmit: () => void;
}

const MAX_NOTES = 300;

export function AuditForm({
  profile,
  onProfileChange,
  infant,
  onInfantChange,
  elderlyMeds,
  onElderlyMedsChange,
  pets,
  onPetsChange,
  notes,
  onNotesChange,
  processedImage,
  onImageProcessed,
  isAnalyzing,
  validationError,
  onValidationError,
  onStepFocus,
  onSubmit,
}: AuditFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    onValidationError(null);
    onStepFocus(3);

    const err = validateImageFile(file);
    if (err) {
      onValidationError(err);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setIsProcessingFile(true);
    try {
      const processed = await processImageForUpload(file);
      onImageProcessed(processed);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unable to process the selected image.';
      onValidationError(msg);
      onImageProcessed(null);
    } finally {
      setIsProcessingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handleFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isAnalyzing) return;
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAnalyzing) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!processedImage) {
      onValidationError('Please upload a photo of your go-bag contents before checking.');
      return;
    }
    if (isAnalyzing || isProcessingFile) return;
    onSubmit();
  };

  const removePhoto = () => {
    onImageProcessed(null);
    onValidationError(null);
    onStepFocus(3);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleLoadSamplePhoto = async () => {
    if (isAnalyzing || isProcessingFile) return;
    onValidationError(null);
    onStepFocus(3);
    setIsProcessingFile(true);
    try {
      const response = await fetch(sampleGobagUrl);
      if (!response.ok) {
        throw new Error('Could not load the sample go-bag photo.');
      }
      const blob = await response.blob();
      const file = new File([blob], 'sample-gobag.jpg', {
        type: blob.type || 'image/jpeg',
      });
      const processed = await processImageForUpload(file);
      onImageProcessed(processed);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unable to load the sample go-bag photo.';
      onValidationError(msg);
      onImageProcessed(null);
    } finally {
      setIsProcessingFile(false);
    }
  };

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6';

  const cardIconBoxClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-400';

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>
      {/* 1. Household Profile */}
      <section id="step-household" className={cardClass}>
        <div className="mb-4 flex items-start gap-3">
          <div className={cardIconBoxClass}>
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Household profile
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
              Tailors the OCD go-bag checklist to your household.
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Household profile"
        >
          <button
            type="button"
            role="radio"
            aria-checked={profile === 'Solo / Boarding House'}
            disabled={isAnalyzing}
            onClick={() => {
              onProfileChange('Solo / Boarding House');
              onStepFocus(1);
            }}
            className={`relative flex min-h-[88px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 ${
              profile === 'Solo / Boarding House'
                ? 'border-teal-700 bg-teal-50/70 text-slate-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-slate-100'
                : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300 dark:hover:bg-slate-800/70'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  profile === 'Solo / Boarding House'
                    ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                    : 'bg-white text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700'
                }`}
              >
                <User className="h-4 w-4" aria-hidden="true" />
              </div>
              {profile === 'Solo / Boarding House' && (
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950"
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <div className="mt-2.5">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Solo / Boarding House
              </div>
              <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                One person, compact bag
              </div>
            </div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={profile === 'Family / Household'}
            disabled={isAnalyzing}
            onClick={() => {
              onProfileChange('Family / Household');
              onStepFocus(1);
            }}
            className={`relative flex min-h-[88px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 ${
              profile === 'Family / Household'
                ? 'border-teal-700 bg-teal-50/70 text-slate-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-slate-100'
                : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300 dark:hover:bg-slate-800/70'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  profile === 'Family / Household'
                    ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                    : 'bg-white text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700'
                }`}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
              </div>
              {profile === 'Family / Household' && (
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950"
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <div className="mt-2.5">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Family / Household
              </div>
              <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Kids, seniors or pets at home
              </div>
            </div>
          </button>
        </div>

        {profile === 'Family / Household' && (
          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Include extra OCD checklist items for:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={infant}
                disabled={isAnalyzing}
                onClick={() => {
                  onInfantChange(!infant);
                  onStepFocus(1);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 sm:text-sm ${
                  infant
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <Baby className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Infant</span>
                {infant && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={elderlyMeds}
                disabled={isAnalyzing}
                onClick={() => {
                  onElderlyMedsChange(!elderlyMeds);
                  onStepFocus(1);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 sm:text-sm ${
                  elderlyMeds
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <HeartPulse className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Elderly or maintenance meds</span>
                {elderlyMeds && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={pets}
                disabled={isAnalyzing}
                onClick={() => {
                  onPetsChange(!pets);
                  onStepFocus(1);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 sm:text-sm ${
                  pets
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <PawPrint className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Pets</span>
                {pets && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Household Notes */}
      <section id="step-notes" className={cardClass}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className={cardIconBoxClass}>
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="household-notes"
                className="font-display block text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Household notes
              </label>
              <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
                Share headcount, medicines, or special needs.
              </p>
            </div>
          </div>
          <span className="font-mono shrink-0 pt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {notes.length} / {MAX_NOTES}
          </span>
        </div>

        <textarea
          id="household-notes"
          rows={3}
          maxLength={MAX_NOTES}
          disabled={isAnalyzing}
          value={notes}
          onFocus={() => onStepFocus(2)}
          onChange={(e) => {
            onNotesChange(e.target.value.slice(0, MAX_NOTES));
            onStepFocus(2);
          }}
          placeholder="Family of 5, lola takes maintenance meds"
          className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-400/20 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400"
        />
      </section>

      {/* 3. Photo Upload */}
      <section id="step-photo" className={cardClass}>
        <div className="mb-4 flex items-start gap-3">
          <div className={cardIconBoxClass}>
            <Camera className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Go-bag photo
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
              Lay items side by side in bright light and open zipped pouches.
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleInputChange}
          disabled={isAnalyzing || isProcessingFile}
          className="sr-only"
          id="gobag-photo-input"
        />

        {!processedImage ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => {
              onStepFocus(3);
            }}
            className={`flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
              isDragging
                ? 'border-teal-700 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-950/40'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-slate-600'
            }`}
          >
            <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-teal-400 dark:ring-slate-700">
              {isProcessingFile ? (
                <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {isProcessingFile ? 'Preparing photo...' : 'Drag and drop one photo here'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              JPEG, PNG, or WebP up to 10 MB · EXIF/GPS metadata is stripped
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isAnalyzing || isProcessingFile}
                onClick={(e) => {
                  e.stopPropagation();
                  onStepFocus(3);
                  fileInputRef.current?.click();
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:focus-visible:outline-teal-400"
              >
                <Camera className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Take photo / Choose file</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing || isProcessingFile}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleLoadSamplePhoto();
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-sm font-semibold text-teal-800 transition-colors duration-150 hover:bg-teal-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-950 dark:focus-visible:outline-teal-400"
              >
                <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Try a sample photo</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
            <img
              src={processedImage.previewDataUrl}
              alt="Prepared preview of your emergency go-bag items"
              referrerPolicy="no-referrer"
              className="max-h-80 min-h-[220px] w-full bg-slate-900/5 object-contain dark:bg-slate-950"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/55 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/65 to-transparent"
            />

            {/* Top-right Replace & Remove overlay buttons */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => {
                  onStepFocus(3);
                  fileInputRef.current?.click();
                }}
                aria-label="Replace photo"
                title="Take photo / Choose file"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 disabled:opacity-60 whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={removePhoto}
                aria-label="Remove selected photo"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/55 bg-slate-950/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors duration-150 hover:border-white/80 hover:bg-slate-950/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 disabled:opacity-60 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5 text-slate-200" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>

            {/* Bottom-left small size info chip */}
            <div className="absolute bottom-3 left-3">
              <span className="inline-flex items-center rounded-full bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-slate-100 backdrop-blur-sm">
                {processedImage.width} × {processedImage.height} px · {processedImage.processedSizeKb}{' '}
                KB JPEG
              </span>
            </div>
          </div>
        )}

        {validationError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}
      </section>

      {/* Primary CTA: sticky bottom bar on mobile, inline on desktop */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:static lg:border-t-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none dark:lg:bg-transparent">
        <div className="mx-auto max-w-[1200px]">
          <button
            type="submit"
            disabled={!processedImage || isAnalyzing || isProcessingFile}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 dark:focus-visible:outline-teal-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Checking your go bag...</span>
              </>
            ) : (
              <span>Check my go bag</span>
            )}
          </button>

          {!processedImage && !isAnalyzing && (
            <p className="mt-1.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
              Upload a photo to enable
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
