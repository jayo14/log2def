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
export default function ViewPrimaryCta({ ctx }: { ctx: DashboardCtx }) {
  const { details, entries, genState, headTitle, orgNotSure, orgScreen, orgWhat, pages, readDone, saveStep2Data, saveStep4Data, saveStep5Data, saveStep6Data, scrRef, setCurrentTab, setInFlow, setLogbookView, setOrgScreen, setStep, shortDurationConfirmed, showToast, startGenerating, startReading, step, studentUnit, trackWizardEvent } = ctx;
  
    if (step === 1) {
      const uploadingCount = pages.filter((p) => p.isUploading || (p.uploadProgress !== undefined && p.uploadProgress < 100) || (!p.id && p.q !== 'error')).length;
      const isAnyUploading = uploadingCount > 0;
      return (
        <button
          className="btn"
          type="button"
          disabled={pages.length === 0 || isAnyUploading}
          aria-disabled={pages.length === 0 || isAnyUploading}
          onClick={async () => {
            if (pages.length === 0 || isAnyUploading) return;
            trackWizardEvent('step1_upload', 'logbook_pages', 'step_completed', { page_count: pages.length });
            setStep(2);
            if (scrRef.current) scrRef.current.scrollTop = 0;
            if (!readDone) {
              await startReading();
            }
          }}
          style={{ flex: 1 }}
        >
          {isAnyUploading ? (
            <>
              <span className="ms" style={{ animation: 'spin 1.2s linear infinite', fontSize: '18px' }}>
                sync
              </span>
              <span>Uploading {uploadingCount} {uploadingCount > 1 ? 'files' : 'file'}…</span>
            </>
          ) : (
            <>
              <span>Next</span>
              <span className="ms" aria-hidden="true">
                arrow_forward
              </span>
            </>
          )}
        </button>
      );
    }
    if (step === 2) {
      const missingCount = FLD.filter(([k]) => !details[k]?.trim()).length;
      const startDateObj = details.start ? new Date(details.start) : null;
      const endDateObj = details.end ? new Date(details.end) : null;
      const durationDays = (startDateObj && endDateObj && !isNaN(startDateObj.getTime()) && !isNaN(endDateObj.getTime()))
        ? Math.round((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 3600 * 24)) + 1
        : 0;
      const isShortDuration = durationDays > 0 && durationDays < 28;
      const isDateInverted = Boolean(details.start && details.end && details.start >= details.end);

      return (
        <button
          className="btn"
          type="button"
          disabled={missingCount > 0 || isDateInverted || (isShortDuration && !shortDurationConfirmed)}
          onClick={async () => {
            if (missingCount > 0 || isDateInverted) return;
            if (isShortDuration && !shortDurationConfirmed) {
              showToast('Please confirm your short training duration.');
              return;
            }
            await saveStep2Data();
            trackWizardEvent('step2_details', 'confirm_details', 'step_completed');
            setStep(3);
            if (scrRef.current) scrRef.current.scrollTop = 0;
          }}
          style={{ flex: 1 }}
        >
          {missingCount > 0
            ? `Fill ${missingCount} more to continue`
            : isDateInverted
            ? 'Fix training dates'
            : isShortDuration && !shortDurationConfirmed
            ? 'Confirm short period'
            : 'Continue'}
          <span className="ms" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      );
    }
    if (step === 3) {
      const un = entries.filter((e) => e.u && !e.ok);
      return (
        <button
          className="btn"
          type="button"
          disabled={un.length > 0}
          onClick={() => {
            setStep(4);
            if (scrRef.current) scrRef.current.scrollTop = 0;
          }}
          style={{ flex: 1 }}
        >
          {un.length ? `Confirm ${un.length} more to continue` : 'Continue'}
          <span className="ms" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      );
    }
    if (step === 4) {
      if (orgScreen < 4) {
        return (
          <button
            className="btn"
            type="button"
            disabled={orgScreen === 1 && !orgWhat.trim() && !orgNotSure}
            onClick={async () => {
              await saveStep4Data();
              trackWizardEvent('step4_organisation', `screen_${orgScreen}`, 'screen_completed');
              setOrgScreen((prev) => (Math.min(4, prev + 1) as 1 | 2 | 3 | 4));
              if (scrRef.current) scrRef.current.scrollTop = 0;
            }}
            style={{ flex: 1 }}
          >
            Next question
            <span className="ms" aria-hidden="true">arrow_forward</span>
          </button>
        );
      }
      return (
        <button
          className="btn"
          type="button"
          disabled={!headTitle.trim() || !studentUnit.trim()}
          onClick={async () => {
            await saveStep4Data();
            trackWizardEvent('step4_organisation', 'screen_4', 'screen_completed');
            setStep(5);
            if (scrRef.current) scrRef.current.scrollTop = 0;
          }}
          style={{ flex: 1 }}
        >
          Continue to Experience
          <span className="ms" aria-hidden="true">arrow_forward</span>
        </button>
      );
    }
    if (step === 5) {
      return (
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await saveStep5Data();
            trackWizardEvent('step5_experience', 'experience_overview', 'step_completed');
            setStep(6);
            if (scrRef.current) scrRef.current.scrollTop = 0;
          }}
          style={{ flex: 1 }}
        >
          Continue to Extras
          <span className="ms" aria-hidden="true">arrow_forward</span>
        </button>
      );
    }
    if (step === 6) {
      return (
        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
          <button
            className="btn s"
            type="button"
            style={{ flex: 1 }}
            onClick={() => {
              setStep(7);
              if (scrRef.current) scrRef.current.scrollTop = 0;
            }}
          >
            Skip all
          </button>
          <button
            className="btn"
            type="button"
            style={{ flex: 2 }}
            onClick={async () => {
              await saveStep6Data();
              setStep(7);
              if (scrRef.current) scrRef.current.scrollTop = 0;
            }}
          >
            Continue
            <span className="ms" aria-hidden="true">arrow_forward</span>
          </button>
        </div>
      );
    }
    // step === 7
    if (genState === 0) {
      const hasMissing = pages.length === 0 || !details.name || !details.matric || !details.dept || !details.inst || !details.co || !details.start || !details.end || entries.length === 0;
      return (
        <button
          className="btn"
          type="button"
          onClick={startGenerating}
          disabled={hasMissing}
          style={{ flex: 1, opacity: hasMissing ? 0.6 : 1, cursor: hasMissing ? 'not-allowed' : 'pointer' }}
        >
          <span className="ms" aria-hidden="true">
            auto_awesome
          </span>
          {hasMissing ? 'Complete missing steps to generate' : 'Generate report'}
        </button>
      );
    }
    if (genState === 1) {
      return (
        <button className="btn" type="button" disabled style={{ flex: 1, opacity: 0.9 }}>
          <span className="ms" aria-hidden="true" style={{ animation: 'spin 1s linear infinite' }}>
            sync
          </span>
          Compiling report… Please wait
        </button>
      );
    }
    return (
      <button
        className="btn"
        type="button"
        onClick={() => {
          setInFlow(false);
          setCurrentTab('logbooks');
          setLogbookView('report');
          if (scrRef.current) scrRef.current.scrollTop = 0;
        }}
        style={{ flex: 1 }}
      >
        <span className="ms" aria-hidden="true">
          menu_book
        </span>
        View in Logbook
      </button>
    );
  
}
