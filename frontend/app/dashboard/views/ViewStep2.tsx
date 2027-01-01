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
import { CollegeField, InstitutionField } from './SchoolFields';


// Extracted from the dashboard page. State and handlers arrive through `ctx`.
export default function ViewStep2({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, details, fieldSources, setDetails, setFieldSources, setShortDurationConfirmed, shortDurationConfirmed, showToast } = ctx;
  
    const startDateObj = details.start ? new Date(details.start) : null;
    const endDateObj = details.end ? new Date(details.end) : null;
    const durationDays = (startDateObj && endDateObj && !isNaN(startDateObj.getTime()) && !isNaN(endDateObj.getTime()))
      ? Math.round((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 3600 * 24)) + 1
      : 0;
    const isShortDuration = durationDays > 0 && durationDays < 28;
    const isDateInverted = Boolean(details.start && details.end && details.start >= details.end);

    return (
      <div className="view" id="step-2">
        <h1 className="wt" id="wh" tabIndex={-1}>
          Confirm your details
        </h1>
        <p className="wd">Pre-filled from your logbook. Tap any value to edit or confirm.</p>

        {isDateInverted && (
          <div className="card" style={{ border: '1px solid #ef4444', background: 'rgba(239, 68, 68, 0.08)', padding: '12px 16px', borderRadius: '12px', marginBottom: '14px', color: '#b91c1c' }}>
            <span className="ms" style={{ verticalAlign: 'middle', marginRight: '6px' }}>error</span>
            <strong>Training start date must be before end date.</strong>
          </div>
        )}

        {isShortDuration && (
          <div className="card" style={{ border: '1px solid #f59e0b', background: 'rgba(245, 158, 11, 0.08)', padding: '14px 16px', borderRadius: '12px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b45309', fontWeight: 600 }}>
              <span className="ms">info</span>
              <span>Short training duration ({durationDays} days)</span>
            </div>
            <p style={{ margin: '6px 0 10px', fontSize: '13px', color: 'var(--tx)' }}>
              Standard SIWES is usually 8 to 24 weeks. Did your department approve this short training period?
            </p>
            {shortDurationConfirmed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#059669', fontWeight: 600 }}>
                <span className="ms">check_circle</span>
                <span>Approved by institution / department</span>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                  onClick={async () => {
                    setShortDurationConfirmed(true);
                    if (activeProject?.id) {
                      try {
                        await projectsApi.saveGuidedIntakeAnswer(activeProject.id, 'short_duration_confirmed', true);
                        showToast('Short training duration confirmed.');
                      } catch {}
                    }
                  }}
                >
                  <span className="ms">check</span> Yes, department approved
                </button>
                <button
                  type="button"
                  className="btn o"
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                  onClick={() => {
                    const el = document.getElementById('details-start') || document.getElementById('details-end');
                    if (el) el.focus();
                  }}
                >
                  Change dates
                </button>
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {FLD.map(([k, label]) => {
            const val = details[k] || '';
            const isMissing = !val.trim();
            const source = fieldSources[k] === 'logbook' ? 'from your logbook' : 'your details';

            return (
              <div
                key={k}
                className="f"
                style={{
                  margin: 0,
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: isMissing ? '1px solid #ef4444' : '1px solid var(--bdr)',
                  background: isMissing ? 'rgba(239, 68, 68, 0.03)' : 'var(--bg)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label htmlFor={`details-${k}`} style={{ fontWeight: 600, fontSize: '13px' }}>
                    {label} <em aria-hidden="true" style={{ color: 'var(--e)' }}>*</em>
                  </label>
                  {!isMissing ? (
                    <span style={{ fontSize: '11px', color: '#059669', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span className="ms" style={{ fontSize: '13px' }}>check_circle</span>
                      {source} · tap to edit
                    </span>
                  ) : (
                    <span style={{ fontSize: '11px', color: '#ef4444', fontWeight: 600 }}>
                      Missing
                    </span>
                  )}
                </div>
                {k === 'fac' ? (
                  <CollegeField
                    id={`details-${k}`}
                    institution={details.inst || ''}
                    value={details[k] || ''}
                    onChange={(v) => {
                      setDetails((prev) => ({ ...prev, [k]: v }));
                      setFieldSources((prev) => ({ ...prev, [k]: 'you added' }));
                    }}
                  />
                ) : k === 'inst' ? (
                  <InstitutionField
                    id={`details-${k}`}
                    value={details[k] || ''}
                    onChange={(v) => {
                      setDetails((prev) => ({ ...prev, [k]: v }));
                      setFieldSources((prev) => ({ ...prev, [k]: 'you added' }));
                    }}
                  />
                ) : (
                  <input
                    id={`details-${k}`}
                    type={k === 'start' || k === 'end' ? 'date' : 'text'}
                    value={val}
                    placeholder={`Enter ${label.toLowerCase()}`}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDetails((prev) => ({ ...prev, [k]: v }));
                      setFieldSources((prev) => ({ ...prev, [k]: 'you added' }));
                    }}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '14px', borderRadius: '8px' }}
                  />
                )}
                {isMissing && (
                  <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#ef4444' }}>
                    Required for your technical report title page and certification.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  
}
