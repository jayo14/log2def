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

// Extracted from the dashboard page. State and handlers arrive through `ctx`.
export default function ViewSettingsView({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, clearActiveProject, createProject, deleteProject, details, hasPaidDigital, isPro, logout, resetReportState, setActiveSheet, setAnswers, setChapterEdits, setCurrentSectionIdx, setDetails, setEditorTab, setEntries, setFieldSources, setGenError, setGenProgress, setGenState, setHasPaidDigital, setInFlow, setLogbookView, setMethod, setPages, setPaymentSuccess, setReadDone, setReadProgress, setReading, setStep, setStep4SaveError, showToast, user, userFullName } = ctx;
  
    const studentName = details.name || userFullName || 'Student';
    const initials = studentName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'ST';

    return (
      <div className="view" id="settings-view">
        <header className="top">
          <span className="sp" />
          {<ViewProjectSwitcher ctx={ctx} />}
          <span className="sp" />
        </header>

        <div className="lg" style={{ paddingBottom: '12px' }}>
          <h1>Settings &amp; Profile</h1>
        </div>

        {/* 1. Student Profile Card */}
        <div className="settings-profile">
          <div className="settings-avatar" aria-hidden="true">
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '17px', color: 'var(--fg)', lineHeight: 1.2 }}>
              {studentName}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span className="chip" style={{ fontSize: '11.5px', padding: '2px 8px' }}>
                {details.matric || 'Matric not set'}
              </span>
              <span className="mut" style={{ fontSize: '12.5px', wordBreak: 'break-all' }}>
                {user?.email || 'No email registered'}
              </span>
            </div>
          </div>
        </div>

        <button
          className="btn o w"
          type="button"
          onClick={() => setActiveSheet({ type: 'editDetails' })}
          style={{ marginBottom: '18px' }}
        >
          <span className="ms" aria-hidden="true">
            edit
          </span>
          Edit Student Details
        </button>

        {/* 2. Academic & Institutional Affiliation */}
        <div className="settings-group">
          <div className="settings-group-title">Academic Affiliation</div>
          <div className="settings-card">
            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  account_balance
                </span>
              </div>
              <div>
                <div className="s-label">Institution</div>
                <div className="s-val">{details.inst || 'Not provided'}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  school
                </span>
              </div>
              <div>
                <div className="s-label">Faculty or College</div>
                <div className="s-val">{details.fac || 'Not provided'}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  science
                </span>
              </div>
              <div>
                <div className="s-label">Department</div>
                <div className="s-val">{details.dept || <span className="mut">Not set</span>}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  article
                </span>
              </div>
              <div>
                <div className="s-label">Official SIWES Template</div>
                <div className="s-val">LASUSTECH Technical Report (Version 1.0)</div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. SIWES Placement & Supervision */}
        <div className="settings-group">
          <div className="settings-group-title">SIWES Placement &amp; Supervision</div>
          <div className="settings-card">
            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  business
                </span>
              </div>
              <div>
                <div className="s-label">Company / Organisation</div>
                <div className="s-val">{details.co || <span className="mut">Not set</span>}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  pin_drop
                </span>
              </div>
              <div>
                <div className="s-label">Workplace Address</div>
                <div className="s-val">{details.addr || <span className="mut">Not set</span>}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  engineering
                </span>
              </div>
              <div>
                <div className="s-label">Attached Department / Unit</div>
                <div className="s-val">{details.unit || <span className="mut">Not set</span>}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  date_range
                </span>
              </div>
              <div>
                <div className="s-label">Training Period</div>
                <div className="s-val">
                  {details.start && details.end ? `${details.start} to ${details.end}` : <span className="mut">Not set</span>}
                </div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  badge
                </span>
              </div>
              <div>
                <div className="s-label">Industry-based Supervisor</div>
                <div className="s-val">{details.sup || <span className="mut">Not set</span>}</div>
              </div>
            </div>

            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <div>
                <div className="s-label">Institution-based Supervisor</div>
                <div className="s-val">{details.isup || <span className="mut">Not set</span>}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Service Pricing & Delivery Specs */}
        <div className="settings-group">
          <div className="settings-group-title">Report Services &amp; Pricing</div>
          <div className="settings-card">
            <div className="settings-row">
              <div className="s-icon">
                <span className="ms" aria-hidden="true">
                  file_download
                </span>
              </div>
              <div style={{ flex: 1 }}>
                <div className="s-label">Digital Download (PDF &amp; Word DOCX)</div>
                <div className="s-val">{isPro ? 'Free (Pro Tier Included)' : 'NGN 2,000'}</div>
              </div>
              {(isPro || hasPaidDigital) && (
                <span className="chip" style={{ background: 'var(--mint)', color: 'var(--g)' }}>
                  {isPro ? 'Pro' : 'Unlocked'}
                </span>
              )}
            </div>

            {!isPro && (
              <div className="settings-row">
                <div className="s-icon">
                  <span className="ms" aria-hidden="true">
                    local_shipping
                  </span>
                </div>
                <div>
                  <div className="s-label">Printed &amp; Spiral Binding Delivery</div>
                  <div className="s-val">NGN 4,000 (LASUSTECH Campus drop-off)</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5. Direct WhatsApp Support */}
        <div className="settings-group">
          <div className="settings-group-title">Direct SIWES Helpdesk</div>
          <div className="settings-card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span className="ms" style={{ color: '#25d366', fontSize: '26px' }}>
                support_agent
              </span>
              <div>
                <b style={{ fontSize: '15px' }}>Official WhatsApp Support</b>
                <p className="mut" style={{ fontSize: '13px', margin: '2px 0 0' }}>
                  Available for report inquiries, payments, and delivery follow-ups.
                </p>
              </div>
            </div>
            <a
              href="https://wa.me/2348096044860?text=Hello%20Log2Def%20Support%2C%20I%20need%20assistance%20with%20my%20SIWES%20technical%20report"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-wa"
              style={{ width: '100%', boxSizing: 'border-box' }}
            >
              <span className="ms" aria-hidden="true">
                chat
              </span>
              Chat on WhatsApp (+234 809 604 4860)
            </a>
          </div>
        </div>

        {/* 6. Storage & Account Actions */}
        <div className="settings-group">
          <div className="settings-group-title">Account &amp; Project</div>
          <button
            className="btn o w"
            type="button"
            style={{ marginBottom: '10px' }}
            onClick={async () => {
              if (typeof window === 'undefined' || !window.confirm('Reset this project and start over? This will clear uploaded logbook pages, entries, and generated reports for the current project.')) return;
              const projectId = activeProject?.id;
              try {
                if (projectId) await deleteProject(projectId);
                resetReportState();
                clearActiveProject();
                await createProject({ title: 'SIWES Technical Report' });
                setDetails({
                  name: userFullName,
                  inst: '',
                  degree: '',
                  fac: 'College of Basic Science',
                  dept: '',
                  matric: '',
                  co: '',
                  addr: '',
                  unit: '',
                  start: '',
                  end: '',
                  sup: '',
                  isup: '',
                });
                setFieldSources({});
                setAnswers({});
                setPages([]);
                setEntries([]);
                setReading(false);
                setReadProgress(0);
                setReadDone(false);
                setStep(1);
                setMethod('manual');
                setGenState(0);
                setGenProgress(0);
                setGenError(null);
                setEditorTab('edit');
                setCurrentSectionIdx(0);
                setChapterEdits({});
                setInFlow(false);
                setLogbookView('pages');
                setHasPaidDigital(false);
                setPaymentSuccess(null);
                setStep4SaveError(null);
                showToast('Project reset. Starting fresh.');
              } catch (err: any) {
                console.error('Reset project failed:', err);
                showToast(err?.message || 'Failed to reset project');
              }
            }}
          >
            <span className="ms" aria-hidden="true">
              restart_alt
            </span>
            Reset project &amp; start over
          </button>

          <button
            className="btn o w"
            type="button"
            onClick={() => {
              showToast('Logged out');
              logout();
            }}
          >
            <span className="ms" aria-hidden="true">
              logout
            </span>
            Log out
          </button>
        </div>

        <p className="mut" style={{ textAlign: 'center', fontSize: '12px', marginTop: '20px', paddingBottom: '20px' }}>
          Log2Def v1.2 · Built for LASUSTECH SIWES Students
        </p>
      </div>
    );
  
}
