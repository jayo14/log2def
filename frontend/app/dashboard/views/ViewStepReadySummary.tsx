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
export default function ViewStepReadySummary({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, chapterEdits, computeLayout, dbReport, details, entries, experienceTools, genError, genProgress, genState, orgWhat, pages, reportImages, scrRef, setCurrentTab, setInFlow, setLogbookView, setStep, startGenerating } = ctx;
  
    const n = pages.length;
    const wk = entries.length;
    const layout = computeLayout();

    // Check completeness
    const missingItems: { label: string; stepTarget: number }[] = [];
    if (pages.length === 0) {
      missingItems.push({ label: 'Logbook pages (Upload at least one page)', stepTarget: 1 });
    }
    if (!details.name || !details.matric || !details.dept || !details.inst || !details.co || !details.start || !details.end) {
      missingItems.push({ label: 'Student and institution details', stepTarget: 2 });
    }
    if (entries.length === 0) {
      missingItems.push({ label: 'Logbook weekly activity entries', stepTarget: 3 });
    }
    const hasOrgInfo = Boolean(
      (orgWhat && orgWhat.trim()) ||
      activeProject?.guided_intake?.organisation_what ||
      activeProject?.guided_intake?.organisation_objectives
    );
    if (!hasOrgInfo) {
      missingItems.push({ label: 'About your organisation (Chapter 2)', stepTarget: 4 });
    }

    const itemsToFix = missingItems.slice(0, 3);
    const isReadyToGenerate = missingItems.length === 0;

    if (genState === 1) {
      return (
        <div className="view" id="step-7-generating">
          <h1 className="wt" id="wh" tabIndex={-1}>
            Compiling your institutional report
          </h1>
          <p className="wd" style={{ color: 'var(--mut)', fontSize: '13.5px', marginBottom: '16px' }}>
            Applying institutional formatting, grounding text to your logbook entries, and compiling preliminary pages…
          </p>
          <div className="card" style={{ padding: '6px 16px' }} role="status">
            {GS.map((x, i) => {
              const d = i < genProgress;
              const c = i === genProgress;
              return (
                <div key={x} className="tk" style={{ padding: '9px 0', borderBottom: i < GS.length - 1 ? '1px solid var(--line)' : 'none' }}>
                  <span
                    className="ms"
                    style={{
                      color: d ? 'var(--g)' : c ? 'var(--gl)' : '#c9c3b2',
                      animation: c ? 'spin 1.4s linear infinite' : 'none',
                    }}
                    aria-hidden="true"
                  >
                    {d ? 'check_circle' : c ? 'sync' : 'radio_button_unchecked'}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <span style={{ fontWeight: c || d ? 700 : 500, color: d || c ? 'var(--ink)' : 'var(--mut)', fontSize: '14px' }}>
                      {x}
                    </span>
                    <small style={{ color: d ? 'var(--g)' : c ? 'var(--g)' : 'var(--mut)', fontWeight: 600 }}>
                      {d ? 'Done' : c ? 'In progress…' : 'Waiting'}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (genState === 2) {
      return (
        <div className="view" id="step-success">
          <div className="card big">
            <div className="ok">
              <span className="ms" aria-hidden="true">
                check
              </span>
            </div>
            <h1 id="wh" tabIndex={-1} style={{ fontSize: '28px', marginTop: '12px' }}>
              Your report is ready
            </h1>
            <p style={{ marginTop: '8px', color: 'var(--mut)', fontSize: '14px' }}>
              Compiled into a complete ~{layout.total} page SIWES technical report ready for review and download.
            </p>
            <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                className="btn w"
                type="button"
                onClick={() => {
                  setInFlow(false);
                  setCurrentTab('logbooks');
                  setLogbookView('report');
                  if (scrRef.current) scrRef.current.scrollTop = 0;
                }}
              >
                <span className="ms" aria-hidden="true">
                  menu_book
                </span>
                Open in Editor &amp; Preview
              </button>
              <button
                className="btn o w"
                type="button"
                onClick={() => {
                  setInFlow(false);
                  setCurrentTab('home');
                  if (scrRef.current) scrRef.current.scrollTop = 0;
                }}
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="view" id="step-7-ready">
        {genError && (
          <div className="card" style={{ border: '1px solid #ef4444', background: '#fef2f2', marginBottom: '14px', padding: '14px 16px' }}>
            <div className="row" style={{ color: '#b91c1c', gap: '6px' }}>
              <span className="ms">error</span>
              <b>Generation Note</b>
            </div>
            <p style={{ margin: '8px 0 14px', fontSize: '13px', color: '#7f1d1d' }}>
              {genError}
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="btn" type="button" onClick={() => startGenerating()} style={{ flex: 1, minWidth: '160px' }}>
                <span className="ms">refresh</span>
                Retry Generating Report
              </button>
              <button
                className="btn o"
                type="button"
                onClick={() => {
                  setStep(4);
                  if (scrRef.current) scrRef.current.scrollTop = 0;
                }}
                style={{ flex: 1, minWidth: '140px' }}
              >
                <span className="ms">apartment</span>
                Step 4: Organisation
              </button>
              <button
                className="btn o"
                type="button"
                onClick={() => {
                  setStep(5);
                  if (scrRef.current) scrRef.current.scrollTop = 0;
                }}
                style={{ flex: 1, minWidth: '140px' }}
              >
                <span className="ms">assignment</span>
                Step 5: Experience
              </button>
              {(dbReport?.sections?.length || Object.keys(chapterEdits).length > 0) && (
                <button
                  className="btn o"
                  type="button"
                  onClick={() => {
                    setInFlow(false);
                    setCurrentTab('logbooks');
                    setLogbookView('report');
                    if (scrRef.current) scrRef.current.scrollTop = 0;
                  }}
                  style={{ flex: 1, minWidth: '160px' }}
                >
                  <span className="ms">menu_book</span>
                  View Draft
                </button>
              )}
            </div>
          </div>
        )}

        {/* Actionable Missing Items Card (Max 3 items) */}
        {!isReadyToGenerate && (
          <div className="card" style={{ border: '1px solid #f59e0b', background: '#fffbeb', marginBottom: '16px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#b45309', fontWeight: 700, fontSize: '13.5px' }}>
              <span className="ms">info</span>
              <span>A few items needed before generation:</span>
            </div>
            <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {itemsToFix.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', background: '#fff', borderRadius: '8px', border: '1px solid #fde68a' }}>
                  <span style={{ fontSize: '13px', color: '#92400e', fontWeight: 600 }}>{item.label}</span>
                  <button
                    type="button"
                    className="tx"
                    onClick={() => {
                      setStep(item.stepTarget);
                      if (scrRef.current) scrRef.current.scrollTop = 0;
                    }}
                    style={{ fontSize: '12px', fontWeight: 700, color: 'var(--g)', padding: '4px 8px' }}
                  >
                    Complete →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
          <span className="chip" style={{ background: 'var(--mint)', color: 'var(--g)', fontWeight: 800 }}>
            <span className="ms" style={{ fontSize: '16px' }} aria-hidden="true">
              auto_awesome
            </span>
            INSTITUTIONAL AI GENERATOR
          </span>
        </div>
        <h1 className="wt" id="wh" tabIndex={-1}>
          {isReadyToGenerate ? 'Ready to generate' : 'Step 7 of 7 · Report Summary'}
        </h1>
        <p className="wd" style={{ marginBottom: '16px', color: 'var(--mut)', fontSize: '13px' }}>
          {isReadyToGenerate ? 'All steps verified. Review details and generate your report.' : 'Please complete the remaining items above to enable generation.'}
        </p>

        {/* Summary Checklist */}
        <div className="gen-checklist">
          {/* 1. Logbook Pages */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">menu_book</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">{n || 0} logbook pages uploaded</div>
              <div className="gi-desc">Page classification and sequence checked</div>
            </div>
            <span className="ms" style={{ color: n > 0 ? 'var(--g)' : 'var(--mut)', fontSize: '20px' }}>
              {n > 0 ? 'check_circle' : 'radio_button_unchecked'}
            </span>
          </div>

          {/* 2. Details Confirmed */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">badge</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">Student &amp; Institution Details</div>
              <div className="gi-desc">
                {details.name || 'Student'} · {details.dept || 'Department'}{details.inst ? ` (${details.inst})` : ''}
              </div>
            </div>
            <span className="ms" style={{ color: details.name && details.matric ? 'var(--g)' : 'var(--mut)', fontSize: '20px' }}>
              {details.name && details.matric ? 'check_circle' : 'radio_button_unchecked'}
            </span>
          </div>

          {/* 3. Logbook Entries */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">event_note</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">{wk} verified logbook entries</div>
              <div className="gi-desc">Technical activities and competencies extracted</div>
            </div>
            <span className="ms" style={{ color: wk > 0 ? 'var(--g)' : 'var(--mut)', fontSize: '20px' }}>
              {wk > 0 ? 'check_circle' : 'radio_button_unchecked'}
            </span>
          </div>

          {/* 4. Organisation Profile */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">apartment</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">Organisation Profile &amp; Structure</div>
              <div className="gi-desc">{details.co || 'Organisation'} · Organogram ready</div>
            </div>
            <span className="ms" style={{ color: hasOrgInfo ? 'var(--g)' : 'var(--mut)', fontSize: '20px' }}>
              {hasOrgInfo ? 'check_circle' : 'radio_button_unchecked'}
            </span>
          </div>

          {/* 5. Experience & Tools */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">handyman</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">Experience &amp; Tools Grounding</div>
              <div className="gi-desc">{experienceTools.length} tools and duties verified</div>
            </div>
            <span className="ms" style={{ color: 'var(--g)', fontSize: '20px' }}>
              check_circle
            </span>
          </div>

          {/* 6. Optional Extras */}
          <div className="gen-item">
            <div className="gi-icon">
              <span className="ms" aria-hidden="true">add_circle</span>
            </div>
            <div className="gi-content">
              <div className="gi-title">Optional Extras</div>
              <div className="gi-desc">
                {reportImages.length > 0 ? `${reportImages.length} workplace photos` : 'Optional sections reviewed'}
              </div>
            </div>
            <span className="ms" style={{ color: 'var(--g)', fontSize: '20px' }}>
              check_circle
            </span>
          </div>
        </div>

        <div className="trust-banner" style={{ marginTop: '16px' }}>
          <span className="ms" aria-hidden="true">
            verified_user
          </span>
          <span>Guaranteed academic integrity — Grounded strictly in your confirmed logbook activities.</span>
        </div>
      </div>
    );
  
}
