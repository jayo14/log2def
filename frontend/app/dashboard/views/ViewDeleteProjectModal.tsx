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
export default function ViewDeleteProjectModal({ ctx }: { ctx: DashboardCtx }) {
  const { deleteProject, loadProjectWorkspace, projectToDelete, setProjectToDelete, showToast } = ctx;
  
  return (
    <div id="delete-report-modal">
      <div
        className="bd"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 80,
          background: 'rgba(15, 23, 41, 0.55)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          animation: 'fade 0.25s',
        }}
        onClick={() => setProjectToDelete(null)}
      />
      <div
        className="sht"
        role="dialog"
        aria-modal="true"
        aria-label="Delete Technical Report"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 81,
          background: 'var(--paper)',
          borderRadius: '32px 32px 0 0',
          padding: '12px 20px calc(24px + var(--sb))',
          maxHeight: '80%',
          overflowY: 'auto',
          boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.25)',
          animation: 'up 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        <div className="hd" />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'rgba(220, 38, 38, 0.12)',
                color: '#dc2626',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <span className="ms" style={{ fontSize: '22px' }}>
                warning
              </span>
            </div>
            <h2 style={{ fontSize: '19px', margin: 0, fontWeight: 800, color: 'var(--ink)' }}>
              Delete Report?
            </h2>
          </div>
          <button
            type="button"
            className="ib"
            onClick={() => setProjectToDelete(null)}
            aria-label="Close dialog"
            style={{ flexShrink: 0 }}
          >
            <span className="ms">close</span>
          </button>
        </div>

        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--ink)',
            lineHeight: 1.5,
            margin: '0 0 20px',
          }}
        >
          Are you sure you want to delete <b>{projectToDelete?.title || 'this report'}</b>? All
          uploaded logbook pages, extracted entries, and compiled reports for this project will be
          permanently removed.
        </p>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn o s"
            onClick={() => setProjectToDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn s"
            style={{ background: '#dc2626', color: '#fff', border: 'none' }}
            onClick={async () => {
              const targetId = projectToDelete.id;
              setProjectToDelete(null);
              try {
                await deleteProject(targetId);
                showToast('Report deleted successfully');
                const nextActive = useProjectStore.getState().activeProject;
                if (nextActive?.id) {
                  await loadProjectWorkspace(nextActive.id);
                }
              } catch (err: any) {
                showToast(err.message || 'Failed to delete report');
              }
            }}
          >
            Delete Report
          </button>
        </div>
      </div>
    </div>
  );

}
