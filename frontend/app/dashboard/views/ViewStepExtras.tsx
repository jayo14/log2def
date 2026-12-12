'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  useProjectStore,
  useReportStore,
} from '@/lib/store';
import { getApiBaseUrl, getAuthToken, projectsApi } from '@/lib/api';
import { detectDeviceOS, isStandaloneApp, DeviceOS } from '@/lib/device';
import { validReportImageCaption } from '@/lib/report-images';
import { SN, GS, SEC, RECOMMENDATION_SUGGESTIONS, FLD, COLLEGES, INSTITUTIONS, CAMPUS_LOCATIONS, LogPage, LogEntry, ReportImage, formatBytes } from '../constants';
import type { DashboardCtx } from '../controller';


// Extracted from the dashboard page. State and handlers arrive through `ctx`.
export default function ViewStepExtras({ ctx }: { ctx: DashboardCtx }) {
  const { acknowledgementText, activeProject, dedicationText, imageError, imageUploading, reportImages, scrRef, setAcknowledgementText, setDedicationText, setImageError, setImageUploading, setReportImages, setStep } = ctx;
  
    const pid = activeProject?.id || useProjectStore.getState().activeProject?.id;
    const uploadImage = async (file: File) => {
      if (!pid) return;
      setImageUploading(true);
      setImageError('');
      try {
        const formData = new FormData();
        formData.append('file', file);
        const caption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        if (!validReportImageCaption(caption)) {
          throw new Error('Each image needs a caption of at least three words. Rename the file or edit it after upload.');
        }
        formData.append('caption', caption);
        formData.append('placement', 'week');
        if (typeof projectsApi?.uploadReportImage === 'function') {
          const saved = await projectsApi.uploadReportImage(pid, formData);
          setReportImages((current) => [...current, saved]);
        }
      } catch (error) {
        setImageError(error instanceof Error ? error.message : 'The image could not be uploaded.');
      } finally {
        setImageUploading(false);
      }
    };

    return (
      <div className="view" id="step-6-extras">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <h1 className="wt" id="wh" tabIndex={-1} style={{ margin: 0 }}>Extras</h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', background: 'var(--card-sub)', color: 'var(--mut)', letterSpacing: '0.4px', textTransform: 'uppercase' }}>All Optional</span>
        </div>
        <p className="wd" style={{ marginBottom: '16px', lineHeight: 1.5, color: 'var(--mut)', fontSize: '13px' }}>
          Personalize your report with a dedication, acknowledgements, or workplace photos. All items here are optional — you can fill any or tap <b>Skip all</b> below.
        </p>

        {/* 1. Dedication (Optional) */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink)' }}>Dedication</span>
            <span style={{ fontSize: '11px', color: 'var(--mut)' }}>Optional</span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '12.5px', color: 'var(--mut)' }}>
            Who do you want to dedicate this technical report to?
          </p>
          <textarea
            className="w-full"
            rows={2}
            value={dedicationText}
            onChange={(e) => setDedicationText(e.target.value)}
            placeholder="e.g. This report is dedicated to Almighty God and to my loving parents for their constant support..."
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              background: 'var(--card-sub)',
              fontSize: '13px',
              color: 'var(--ink)',
              resize: 'vertical',
            }}
          />
        </div>

        {/* 2. Acknowledgements (Optional) */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink)' }}>Acknowledgements</span>
            <span style={{ fontSize: '11px', color: 'var(--mut)' }}>Optional</span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '12.5px', color: 'var(--mut)' }}>
            Who helped you during your training? Quick chips:
          </p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {['God Almighty', 'My Parents & Family', 'Industry Supervisor', 'Institution Supervisor'].map((chip) => (
              <button
                key={chip}
                type="button"
                className="chip"
                onClick={() => {
                  setAcknowledgementText((prev) => {
                    const clean = prev.trim();
                    if (!clean) return `I express special gratitude to ${chip}.`;
                    return `${clean} Also to ${chip}.`;
                  });
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: '14px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  border: '1px solid var(--line)',
                  background: 'var(--card-sub)',
                  color: 'var(--ink)',
                }}
              >
                + {chip}
              </button>
            ))}
          </div>
          <textarea
            className="w-full"
            rows={2}
            value={acknowledgementText}
            onChange={(e) => setAcknowledgementText(e.target.value)}
            placeholder="e.g. My sincere appreciation to my industrial-based supervisor, colleagues, and institution staff..."
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              background: 'var(--card-sub)',
              fontSize: '13px',
              color: 'var(--ink)',
              resize: 'vertical',
            }}
          />
        </div>

        {/* 3. Workplace Photos (Optional, max 6) */}
        <div className="card" style={{ padding: '16px 18px', borderRadius: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink)' }}>Workplace Photos</span>
            <span style={{ fontSize: '11px', color: 'var(--mut)' }}>Max 6 photos</span>
          </div>
          <p style={{ margin: '0 0 12px', fontSize: '12.5px', color: 'var(--mut)' }}>
            Attach photos of your work, tools, or projects to include in your technical report.
          </p>

          <div
            onClick={() => {
              if (!imageUploading && reportImages.length < 6) {
                document.getElementById('step6-image-input')?.click();
              }
            }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px 16px',
              borderRadius: '14px',
              border: '1.5px dashed var(--line)',
              background: 'var(--card-sub)',
              cursor: reportImages.length >= 6 ? 'not-allowed' : 'pointer',
              textAlign: 'center',
            }}
          >
            <span className="ms" style={{ fontSize: '28px', color: 'var(--g)', marginBottom: '4px' }}>
              {reportImages.length >= 6 ? 'task_alt' : 'add_photo_alternate'}
            </span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink)' }}>
              {reportImages.length >= 6 ? 'Maximum 6 photos reached' : 'Tap to add photos'}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--mut)', marginTop: '2px' }}>
              {reportImages.length === 0
                ? 'Supports JPG, PNG, WebP or HEIC'
                : `${reportImages.length} of 6 photos added`}
            </span>
          </div>

          <input
            id="step6-image-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            disabled={imageUploading || reportImages.length >= 6}
            style={{ display: 'none' }}
            onChange={async (event) => {
              const files = Array.from(event.target.files || []);
              for (const file of files) await uploadImage(file);
              event.currentTarget.value = '';
            }}
          />

          {imageUploading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', marginTop: '12px', color: 'var(--g)', fontSize: '13px', fontWeight: 600 }}>
              <span className="ms" style={{ animation: 'spin 1s linear infinite' }}>sync</span>
              Processing photo…
            </div>
          )}

          {imageError && (
            <div style={{ padding: '10px 14px', marginTop: '12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', color: '#b91c1c', fontSize: '12px' }}>
              {imageError}
            </div>
          )}

          {reportImages.length > 0 && (
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {reportImages.map((image, index) => {
                const hasValidCaption = validReportImageCaption(image.caption);
                return (
                  <div
                    key={image.id}
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: '1px solid var(--line)',
                      background: 'var(--card)',
                    }}
                  >
                    {image.processed_url ? (
                      <img
                        src={image.processed_url}
                        alt={image.caption}
                        style={{
                          width: '56px',
                          height: '56px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          flexShrink: 0,
                          border: '1px solid var(--line)',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '8px',
                          background: 'var(--card-sub)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <span className="ms" style={{ color: 'var(--mut)' }}>image</span>
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <input
                        value={image.caption}
                        placeholder="Caption (min. 3 words)"
                        aria-label={`Caption for image ${index + 1}`}
                        onChange={(event) =>
                          setReportImages((current) =>
                            current.map((item) => (item.id === image.id ? { ...item, caption: event.target.value } : item))
                          )
                        }
                        onBlur={() => {
                          if (validReportImageCaption(image.caption) && typeof projectsApi?.updateReportImage === 'function') {
                            projectsApi.updateReportImage(pid!, image.id, { caption: image.caption }).catch(() => {});
                          }
                        }}
                        style={{
                          width: '100%',
                          border: 'none',
                          borderBottom: hasValidCaption ? '1px solid var(--line)' : '1px solid #f87171',
                          background: 'transparent',
                          fontSize: '13px',
                          fontWeight: 600,
                          padding: '2px 0',
                          outline: 'none',
                        }}
                      />
                      <select
                        value={image.placement}
                        aria-label={`Placement for image ${index + 1}`}
                        onChange={(event) => {
                          const placement = event.target.value;
                          setReportImages((current) =>
                            current.map((item) => (item.id === image.id ? { ...item, placement } : item))
                          );
                          if (typeof projectsApi?.updateReportImage === 'function') {
                            projectsApi.updateReportImage(pid!, image.id, { placement }).catch(() => {});
                          }
                        }}
                        style={{
                          fontSize: '11px',
                          color: 'var(--mut)',
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        <option value="week">Chapter 3: Weekly Activity</option>
                        <option value="organisation">Chapter 2: Organisation Profile</option>
                        <option value="tools">Chapter 3: Equipment & Tools</option>
                        <option value="projects">Chapter 3: Key Projects</option>
                        <option value="challenges">Chapter 3: Workplace Challenges</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      className="tx"
                      title="Remove image"
                      onClick={async () => {
                        if (typeof projectsApi?.deleteReportImage === 'function') {
                          await projectsApi.deleteReportImage(pid!, image.id);
                        }
                        setReportImages((current) => current.filter((item) => item.id !== image.id));
                      }}
                      style={{
                        padding: '6px',
                        borderRadius: '6px',
                        color: 'var(--mut)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                    >
                      <span className="ms" style={{ fontSize: '18px' }}>close</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Skip All one-tap */}
        <div style={{ textAlign: 'center', margin: '8px 0 16px' }}>
          <button
            type="button"
            className="tx"
            onClick={() => {
              setStep(7);
              if (scrRef.current) scrRef.current.scrollTop = 0;
            }}
            style={{ fontSize: '13px', color: 'var(--mut)', fontWeight: 600 }}
          >
            Skip all extras and view summary →
          </button>
        </div>
      </div>
    );
  
}
