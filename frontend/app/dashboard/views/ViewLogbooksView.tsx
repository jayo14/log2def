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
import ViewProjectSwitcher from './ViewProjectSwitcher';
import ViewActiveProjectBanner from './ViewActiveProjectBanner';
import ViewReportViewer from './ViewReportViewer';

// Extracted from the dashboard page. State and handlers arrive through `ctx`.
export default function ViewLogbooksView({ ctx }: { ctx: DashboardCtx }) {
  const { computeLayout, details, entries, genState, goToFlow, logbookView, pages, readDone, reading, setLogbookView } = ctx;
  
    const un = entries.filter((e) => e.u && !e.ok).length;
    const st = !readDone ? (reading ? 'Reading' : 'Not read yet') : un ? `${un} to check` : 'Reviewed';

    return (
      <div className="view" id={logbookView === 'report' ? 'technical-report' : 'logbook-pages'}>
        <header className="top">
          <span className="sp" />
          {<ViewProjectSwitcher ctx={ctx} />}
          <span className="sp" />
        </header>

        <div className="lg" style={{ paddingBottom: '12px' }}>
          <h1>My Logbooks</h1>
        </div>

        {<ViewActiveProjectBanner ctx={ctx} />}

        {/* Sub-tab segmented toggle: Logbook Pages vs Technical Report */}
        <div className="seg" role="tablist" aria-label="Logbook tabs" style={{ marginBottom: '14px' }}>
          <button
            role="tab"
            type="button"
            aria-selected={logbookView === 'pages'}
            onClick={() => setLogbookView('pages')}
          >
            Logbook Pages ({pages.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={logbookView === 'report'}
            onClick={() => setLogbookView('report')}
          >
            Technical Report {genState === 2 ? '•' : ''}
          </button>
        </div>

        {logbookView === 'report' ? (
          <ViewReportViewer ctx={ctx} />
        ) : !pages.length ? (
          <div className="card big">
            <div className="ok">
              <span className="ms" aria-hidden="true">
                photo_camera
              </span>
            </div>
            <h2>No logbook yet</h2>
            <p>Add your logbook to begin.</p>
            <button
              className="btn w"
              type="button"
              onClick={() => goToFlow(1)}
              style={{ textDecoration: 'none', marginTop: '20px' }}
            >
              Start a new report
            </button>
          </div>
        ) : (
          <>
            <div className="card">
              <div className="row sb">
                <b>SIWES logbook</b>
                <span className={`chip${un ? ' w' : ''}`}>{st}</span>
              </div>
              <p className="mut" style={{ margin: '6px 0 14px', fontSize: '14px' }}>
                {pages.length} page{pages.length === 1 ? '' : 's'}
                {details.co ? ` · ${details.co}` : ''}
              </p>
              <button className="btn w s" type="button" onClick={() => goToFlow(2)}>
                Add or Reorder Pages
              </button>
            </div>

            {/* List of thumbnails */}
            <h2 className="sh" style={{ fontSize: '17px', margin: '18px 2px 10px' }}>
              Captured Pages ({pages.length})
            </h2>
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
                  <span className="n" title={p.n || (i === 0 ? 'Cover' : `Page ${i}`)}>
                    {p.n ? (p.n.length > 14 ? p.n.slice(0, 11) + '…' : p.n) : (i === 0 ? 'Cover' : `Page ${i}`)}
                  </span>
                </div>
              ))}
            </div>

            {genState === 2 && (
              <div className="card" style={{ marginTop: '16px', background: 'var(--mint)', border: 'none' }}>
                <div className="row sb">
                  <div>
                    <b>Technical Report Ready</b>
                    <p style={{ fontSize: '13px', color: 'var(--gd)', margin: '2px 0 0' }}>
                      About {computeLayout().total} pages generated
                    </p>
                  </div>
                  <button
                    className="btn s"
                    type="button"
                    onClick={() => setLogbookView('report')}
                    style={{ background: 'var(--gd)' }}
                  >
                    View Report
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  
}
