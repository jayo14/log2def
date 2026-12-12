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
export default function ViewActiveProjectBanner({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, projects, switchTab } = ctx;
  
    if (!activeProject) return null;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: 'rgba(6, 107, 77, 0.05)',
          borderRadius: '12px',
          border: '1px solid rgba(6, 107, 77, 0.12)',
          margin: '0 0 16px',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span className="ms" style={{ color: 'var(--g)', fontSize: '20px', flexShrink: 0 }}>
            assignment
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                color: 'var(--mut)',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              Active Technical Report
            </div>
            <div
              style={{
                fontSize: '13.5px',
                fontWeight: 800,
                color: 'var(--ink)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activeProject.title || 'SIWES Technical Report'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => switchTab('reports')}
          style={{
            padding: '5px 10px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'var(--gd)',
            background: '#fff',
            border: '1px solid rgba(6, 107, 77, 0.2)',
            borderRadius: '8px',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          All Reports ({projects.length})
        </button>
      </div>
    );
  
}
