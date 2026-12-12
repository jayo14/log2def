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

// Extracted from the dashboard page. State and handlers arrive through `ctx`.
export default function ViewHomeView({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, details, deviceOS, genState, goToFlow, handleInstallClick, hasStarted, installDismissed, isInstalled, pages, setLogbookView, step, stepIcons, stepNames, stepSubtitles, switchTab, user } = ctx;
  
    const s = Math.min(step, 5);
    const n = pages.length;

    return (
      <div className="view" id="home-view" suppressHydrationWarning>
        <header className="top">
          <span className="sp" />
          {<ViewProjectSwitcher ctx={ctx} />}
          {!isInstalled && !installDismissed ? (
            <button
              type="button"
              className="ib"
              onClick={handleInstallClick}
              title={
                deviceOS === 'ios'
                  ? 'Install on iPhone / iPad'
                  : deviceOS === 'android'
                  ? 'Install Android App'
                  : 'Install Log2Def App'
              }
              aria-label="Install App"
            >
              <span className="ms" style={{ color: 'var(--g)', fontSize: '20px' }}>
                {deviceOS === 'ios' ? 'phone_iphone' : deviceOS === 'android' ? 'android' : 'download'}
              </span>
            </button>
          ) : (
            <span className="sp" />
          )}
        </header>

        <div className="lg">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <p style={{ margin: '0 0 4px', fontWeight: 700, color: 'var(--mut)' }}>
                Hi, {user?.first_name || (details.name ? details.name.split(' ')[0] : 'there')}
              </p>
              {activeProject?.full_name ? (
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--gd)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span className="ms" style={{ fontSize: '15px' }}>badge</span>
                  <span>Report for: <b>{activeProject.full_name}</b>{activeProject.matric_number ? ` (${activeProject.matric_number})` : ''}</span>
                </div>
              ) : null}
              <h1>
                Logbook in.
                <br />
                Report out.
              </h1>
            </div>
            {!isInstalled && !installDismissed && (
              <button
                type="button"
                onClick={handleInstallClick}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '20px',
                  background: 'var(--mint)',
                  color: 'var(--gd)',
                  border: '1px solid rgba(6,107,77,0.2)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                  marginTop: '4px',
                }}
                title={
                  deviceOS === 'ios'
                    ? 'Install Log2Def on your iPhone or iPad'
                    : deviceOS === 'android'
                    ? 'Install Log2Def Android App'
                    : 'Install Log2Def App'
                }
              >
                <span className="ms" style={{ fontSize: '18px', color: 'var(--g)' }}>
                  {deviceOS === 'ios' ? 'phone_iphone' : deviceOS === 'android' ? 'android' : 'download'}
                </span>
                <span>
                  {deviceOS === 'ios'
                    ? 'Install'
                    : deviceOS === 'android'
                    ? 'Install'
                    : 'Install'}
                </span>
              </button>
            )}
          </div>
        </div>

        {<ViewActiveProjectBanner ctx={ctx} />}

        {/* OS-Aware Install Button / Banner */}
        {!isInstalled && !installDismissed && (
          <div
            className="install-card"
            style={{
              marginBottom: '16px',
              padding: '12px 14px',
              background: 'var(--card)',
              border: '1px solid var(--line)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: '0 2px 8px rgba(20, 32, 27, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <span
                className="ms"
                style={{
                  color: 'var(--g)',
                  fontSize: '22px',
                  background: 'var(--mint)',
                  padding: '7px',
                  borderRadius: '12px',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {deviceOS === 'ios' ? 'phone_iphone' : deviceOS === 'android' ? 'android' : 'download'}
              </span>
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontWeight: 700,
                    fontSize: '13px',
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {deviceOS === 'ios'
                    ? 'Install on iPhone / iPad'
                    : deviceOS === 'android'
                    ? 'Install Android App'
                    : 'Install Log2Def App'}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: '11px',
                    color: 'var(--mut)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {deviceOS === 'ios'
                    ? 'Tap Share → Add to Home Screen'
                    : deviceOS === 'android'
                    ? '1-tap install & offline access'
                    : 'Get the native app experience'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstallClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '8px 14px',
                background: 'var(--g)',
                color: '#fff',
                border: 'none',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0,
                boxShadow: '0 2px 4px rgba(6,107,77,0.2)',
              }}
            >
              <span className="ms" style={{ fontSize: '15px' }}>
                {deviceOS === 'ios' ? 'ios_share' : 'download'}
              </span>
              Install
            </button>
          </div>
        )}

        {/* Hero Card */}
        <section className="hero" aria-label="Your report">
          <span className="chip" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}>
            <span className="ms" aria-hidden="true">
              {stepIcons[s - 1]}
            </span>
            {hasStarted ? `Step ${s} of 7` : '7 steps'}
          </span>
          <h2>{hasStarted ? stepNames[s - 1] : 'New report'}</h2>
          <p>{hasStarted ? stepSubtitles[s - 1] : 'Photos to PDF or Word'}</p>
          <div className="wp" aria-hidden="true">
            {stepNames.map((_, k) => (
              <i key={k} className={hasStarted && k < s ? 'on' : ''} />
            ))}
          </div>
          <button
            className="btn"
            type="button"
            onClick={() => goToFlow(s)}
            style={{ textDecoration: 'none', marginTop: '16px' }}
          >
            {hasStarted ? 'Continue' : 'Start'}
            <span className="ms" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </section>

        {/* Your Steps */}
        <h2 className="sh">Your steps</h2>
        <div className="card" style={{ padding: '4px 14px' }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {stepNames.map((x, i) => {
              const k = !hasStarted ? (i === 0 ? 'c' : 'u') : i + 1 < s ? 'd' : i + 1 === s ? 'c' : 'u';
              const can = k !== 'u';
              return (
                <li key={x}>
                  <button
                    className={`rm ${k}`}
                    type="button"
                    disabled={!can}
                    onClick={() => {
                      if (can) goToFlow(i + 1);
                    }}
                    aria-current={k === 'c' ? 'step' : undefined}
                  >
                    <span className="ji">
                      <span className="ms" aria-hidden="true">
                        {k === 'd' ? 'check' : stepIcons[i]}
                      </span>
                    </span>
                    <span>
                      {x}
                      <small>{k === 'd' ? 'Done' : k === 'c' ? 'Next' : 'Later'}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* 2 Bottom Quick Links */}
        <div className="tl2">
          <button
            type="button"
            onClick={() => {
              setLogbookView('pages');
              switchTab('logbooks');
            }}
          >
            <span className="ms" aria-hidden="true">
              menu_book
            </span>
            <b>Logbook</b>
            <small>{n ? `${n} page${n === 1 ? '' : 's'}` : 'None yet'}</small>
          </button>
          <button
            type="button"
            onClick={() => {
              setLogbookView('report');
              switchTab('logbooks');
            }}
          >
            <span className="ms" aria-hidden="true">
              description
            </span>
            <b>Report</b>
            <small>{genState === 2 ? 'Draft ready' : 'Not yet'}</small>
          </button>
        </div>
      </div>
    );
  
}
