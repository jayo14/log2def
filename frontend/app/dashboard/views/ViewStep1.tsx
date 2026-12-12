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
export default function ViewStep1({ ctx }: { ctx: DashboardCtx }) {
  const { camInputRef, fileInputRef, handleFilesAdded, movePage, pages, removePage, startCamera } = ctx;
  
    const n = pages.length;

    return (
      <div className="view" id="step-1">
        <h1 className="wt" id="wh" tabIndex={-1}>
          Upload your logbook
        </h1>
        <p className="wd">Cover to last page, in order. The page check runs immediately to sequence your weeks.</p>

        <div className="row">
          <button className="btn" type="button" onClick={() => startCamera()} style={{ flex: 1 }}>
            <span className="ms" aria-hidden="true">
              photo_camera
            </span>
            Take photos
          </button>
          <label className="btn o" style={{ flex: 1, position: 'relative' }}>
            <span className="ms" aria-hidden="true">
              upload_file
            </span>
            Upload files
            <input
              ref={fileInputRef}
              className="fi"
              id="upl"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*,application/pdf,.pdf,.docx,.doc,.txt,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,text/plain,text/markdown"
              multiple
              aria-label="Upload logbook documents (PDF, Word, Text, Images)"
              onChange={(e) => handleFilesAdded(e.target.files)}
            />
          </label>
        </div>

        <input
          ref={camInputRef}
          id="cam"
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          hidden
          onChange={(e) => handleFilesAdded(e.target.files)}
        />

        {/* Upload status banner if uploads are pending */}
        {pages.some((p) => p.isUploading || (p.uploadProgress !== undefined && p.uploadProgress < 100)) && (() => {
          const uploading = pages.filter((p) => p.isUploading || (p.uploadProgress !== undefined && p.uploadProgress < 100));
          const totalBytes = uploading.reduce((sum, p) => sum + (p.totalBytes || 0), 0);
          const uploadedBytes = uploading.reduce((sum, p) => sum + (p.bytesUploaded || 0), 0);
          const avgPct = totalBytes > 0
            ? Math.round((uploadedBytes / totalBytes) * 100)
            : Math.round(uploading.reduce((sum, p) => sum + (p.uploadProgress || 0), 0) / uploading.length);
          const isAlmostDone = avgPct >= 90;

          return (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: isAlmostDone ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.08)',
                border: `1px solid ${isAlmostDone ? 'rgba(16, 185, 129, 0.4)' : 'rgba(16, 185, 129, 0.24)'}`,
                color: 'var(--g)',
                fontSize: '13px',
                fontWeight: 600,
                margin: '12px 0',
              }}
              role="status"
              aria-live="polite"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="ms" style={{ animation: 'spin 1.2s linear infinite', fontSize: '20px' }}>
                  sync
                </span>
                <div>
                  <div>
                    Uploading {uploading.length} file{uploading.length > 1 ? 's' : ''}:{' '}
                    <strong style={{ fontSize: '14px' }}>{avgPct}%</strong>
                    {isAlmostDone && (
                      <span style={{ marginLeft: '8px', color: '#059669', fontWeight: 700 }}>
                        — Almost done!
                      </span>
                    )}
                  </div>
                  {totalBytes > 0 && (
                    <div style={{ fontSize: '11px', opacity: 0.8, fontWeight: 500, marginTop: '2px' }}>
                      {formatBytes(uploadedBytes)} of {formatBytes(totalBytes)} transferred
                    </div>
                  )}
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '44px',
                  height: '44px',
                  borderRadius: '999px',
                  background: isAlmostDone ? '#059669' : 'var(--g)',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 800,
                  boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
                }}
              >
                {avgPct}%
              </div>
            </div>
          );
        })()}

        {n ? (
          <>
            <div className="t3" role="list">
              {pages.map((p, i) => (
                <div key={i} className="th" role="listitem">
                  {p.isUploading ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px 6px',
                        boxSizing: 'border-box',
                        background: 'var(--bg)',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '999px',
                          border: `3px solid ${(p.uploadProgress ?? 0) >= 90 ? '#059669' : 'rgba(16, 185, 129, 0.4)'}`,
                          background: (p.uploadProgress ?? 0) >= 90 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.05)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: (p.uploadProgress ?? 0) >= 90 ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <span style={{ fontSize: '15px', fontWeight: 800, color: (p.uploadProgress ?? 0) >= 90 ? '#059669' : 'var(--g)', lineHeight: 1 }}>
                          {Math.round(p.uploadProgress ?? 0)}%
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--ink)',
                          maxWidth: '90%',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: '6px',
                        }}
                        title={p.n}
                      >
                        {p.n}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: (p.uploadProgress ?? 0) >= 90 ? '#059669' : 'var(--g)',
                          marginTop: '2px',
                        }}
                      >
                        {(p.uploadProgress ?? 0) >= 100
                          ? 'Complete'
                          : (p.uploadProgress ?? 0) >= 90
                          ? 'Almost done…'
                          : 'Uploading…'}
                      </span>
                      {p.totalBytes ? (
                        <span style={{ fontSize: '9px', color: 'var(--ink)', opacity: 0.65, marginTop: '2px' }}>
                          {formatBytes(p.bytesUploaded)} / {formatBytes(p.totalBytes)}
                        </span>
                      ) : null}
                    </div>
                  ) : p.th ? (
                    <img src={p.th} alt={`Page ${i + 1}`} />
                  ) : (
                    <span className="ms" style={{ fontSize: '34px', color: 'var(--g)' }} aria-hidden="true">
                      {p.pdf ? 'picture_as_pdf' : (p.n?.toLowerCase().endsWith('.doc') || p.n?.toLowerCase().endsWith('.docx')) ? 'description' : (p.n?.toLowerCase().endsWith('.txt') || p.n?.toLowerCase().endsWith('.md')) ? 'article' : 'insert_drive_file'}
                    </span>
                  )}
                  {p.q === 'dark' && (
                    <button
                      className="chip w"
                      type="button"
                      onClick={() => startCamera(i)}
                      style={{ position: 'absolute', left: '6px', top: '6px', border: 0, cursor: 'pointer' }}
                    >
                      <span className="ms" aria-hidden="true">
                        refresh
                      </span>
                      Dark. Retake
                    </button>
                  )}
                  <span className="n" title={p.n || (i === 0 ? 'Cover' : `Page ${i}`)}>
                    {p.n ? (p.n.length > 14 ? p.n.slice(0, 11) + '…' : p.n) : (i === 0 ? 'Cover' : `Page ${i}`)}
                  </span>
                  <button
                    className="ib x"
                    type="button"
                    onClick={() => removePage(i)}
                    aria-label={`Remove page ${i + 1}`}
                  >
                    <span className="ms" style={{ fontSize: '18px' }} aria-hidden="true">
                      close
                    </span>
                  </button>
                  <div className="mv">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => movePage(i, -1)}
                      aria-label={`Move page ${i + 1} earlier`}
                    >
                      <span className="ms" style={{ fontSize: '18px' }} aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={i === n - 1}
                      onClick={() => movePage(i, 1)}
                      aria-label={`Move page ${i + 1} later`}
                    >
                      <span className="ms" style={{ fontSize: '18px' }} aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="hint" role="status">
              {n} page{n === 1 ? '' : 's'} added
            </p>
          </>
        ) : (
          <div className="card empty" style={{ marginTop: '16px', padding: '30px' }}>
            <p style={{ margin: 0, color: 'var(--mut)' }}>No pages yet</p>
          </div>
        )}
      </div>
    );
  
}
