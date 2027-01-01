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
export default function ViewReportsView({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, downloadLoading, executeRealFileDownload, goToFlow, handleSwitchProject, isSwitchingProject, isSwitchingRef, projects, reportsFilter, setCheckoutModal, setIsCreateReportModalOpen, setLogbookView, setProjectToDelete, setReportsFilter, switchTab, switchingProjectId, switchingToIdRef, user } = ctx;
  
    const filteredProjects = projects.filter((proj) => {
      const isPaid =
        proj.is_paid ||
        (proj.payment_orders && proj.payment_orders.some((po: any) => po.status === 'paid'));
      const isReady = proj.report_status === 'ready' || isPaid;
      if (reportsFilter === 'ready') return isReady;
      if (reportsFilter === 'in_progress')
        return !isReady && (proj.source_documents?.length || 0) > 0;
      return true;
    });

    const readyCount = projects.filter(
      (p) =>
        p.is_paid ||
        p.report_status === 'ready' ||
        (p.payment_orders && p.payment_orders.some((po: any) => po.status === 'paid'))
    ).length;
    const inProgressCount = projects.filter(
      (p) =>
        !p.is_paid &&
        p.report_status !== 'ready' &&
        (!p.payment_orders || !p.payment_orders.some((po: any) => po.status === 'paid')) &&
        (p.source_documents?.length || 0) > 0
    ).length;

    return (
      <div className="view" id="reports-view">
        <header className="top">
          <span className="sp" />
          {<ViewProjectSwitcher ctx={ctx} />}
          <span className="sp" />
        </header>

        <div className="lg" style={{ paddingBottom: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div>
              <h1 style={{ margin: 0 }}>Technical Reports</h1>
              <p
                style={{
                  margin: '4px 0 0',
                  color: 'var(--mut)',
                  fontSize: '13.5px',
                  fontWeight: 600,
                }}
              >
                {projects.length} {projects.length === 1 ? 'report project' : 'report projects'} in
                your account
              </p>
            </div>
            <button
              type="button"
              className="btn s"
              style={{
                background: 'var(--g)',
                color: '#fff',
                border: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                padding: '9px 16px',
                borderRadius: '10px',
              }}
              onClick={() => setIsCreateReportModalOpen(true)}
            >
              <span className="ms" aria-hidden="true" style={{ fontSize: '18px' }}>
                add
              </span>
              New Report
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        {projects.length > 0 && (
          <div
            className="seg"
            role="tablist"
            aria-label="Report filter tabs"
            style={{ marginBottom: '16px' }}
          >
            <button
              role="tab"
              type="button"
              aria-selected={reportsFilter === 'all'}
              onClick={() => setReportsFilter('all')}
            >
              All Reports ({projects.length})
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={reportsFilter === 'ready'}
              onClick={() => setReportsFilter('ready')}
            >
              Ready ({readyCount})
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={reportsFilter === 'in_progress'}
              onClick={() => setReportsFilter('in_progress')}
            >
              In Progress ({inProgressCount})
            </button>
          </div>
        )}

        {projects.length === 0 ? (
          <div className="card big">
            <div className="ok">
              <span className="ms" aria-hidden="true">
                description
              </span>
            </div>
            <h2>No technical reports yet</h2>
            <p>
              Initialize your first SIWES report to upload logbook pages, review extracted entries,
              and compile an institutional report.
            </p>
            <button
              className="btn w"
              type="button"
              onClick={() => setIsCreateReportModalOpen(true)}
              style={{ textDecoration: 'none', marginTop: '20px' }}
            >
              + Create your first report
            </button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="card" style={{ padding: '28px', textAlign: 'center' }}>
            <span className="ms" style={{ fontSize: '32px', color: 'var(--mut)' }}>
              filter_list_off
            </span>
            <h3 style={{ margin: '8px 0 4px', fontSize: '16px', fontWeight: 800 }}>
              No reports in this category
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--mut)' }}>
              Switch to "All Reports" to view all your technical reports.
            </p>
            <button
              type="button"
              className="btn o s"
              style={{ marginTop: '14px' }}
              onClick={() => setReportsFilter('all')}
            >
              View all reports
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredProjects.map((proj) => {
              const isActive = proj.id === activeProject?.id;
              const isProjectPro =
                proj.tier === 'pro' ||
                proj.is_pro === true ||
                (user as any)?.tier === 'pro';
              const isPaid =
                isProjectPro ||
                proj.is_paid ||
                (proj.payment_orders &&
                  proj.payment_orders.some((po: any) => po.status === 'paid'));
              const isReady = proj.report_status === 'ready' || isPaid;
              const docCount = proj.source_documents?.length || 0;
              const pageCount = proj.actual_page_count || proj.estimated_pages || 0;

              return (
                <div
                  key={proj.id}
                  className="card"
                  style={{
                    padding: '18px',
                    border: isActive ? '2px solid var(--g)' : '1px solid var(--line)',
                    position: 'relative',
                  }}
                >
                  <div className="row sb" style={{ alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <b style={{ fontSize: '16.5px', color: 'var(--ink)' }}>
                          {proj.title || 'SIWES Technical Report'}
                        </b>
                        {isActive && (
                          <span
                            className="chip"
                            style={{
                              background: 'var(--mint)',
                              color: 'var(--gd)',
                              fontSize: '11px',
                              fontWeight: 800,
                              padding: '2px 8px',
                            }}
                          >
                            Active
                          </span>
                        )}
                      </div>
                      {proj.full_name && (
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: 'var(--gd)',
                            marginTop: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <span className="ms" style={{ fontSize: '16px' }}>
                            person
                          </span>
                          <span>{proj.full_name}</span>
                          {proj.matric_number ? (
                            <span style={{ color: 'var(--mut)', fontWeight: 500, fontSize: '12px' }}>
                              · {proj.matric_number}
                            </span>
                          ) : null}
                        </div>
                      )}
                      <p className="mut" style={{ margin: '3px 0 0', fontSize: '13px' }}>
                        {proj.organization_name ? `${proj.organization_name} · ` : ''}
                        {proj.department ? `${proj.department} · ` : ''}
                        {proj.university_name || 'School not set'}
                      </p>
                    </div>

                    <div>
                      {isProjectPro ? (
                        <span
                          className="chip"
                          style={{ background: '#dcfce7', color: '#15803d', fontWeight: 800 }}
                        >
                          ✓ Pro Tier
                        </span>
                      ) : isPaid ? (
                        <span
                          className="chip"
                          style={{ background: '#dcfce7', color: '#15803d', fontWeight: 800 }}
                        >
                          ✓ Paid &amp; Ready
                        </span>
                      ) : isReady ? (
                        <span
                          className="chip"
                          style={{ background: '#dbeafe', color: '#1d4ed8', fontWeight: 700 }}
                        >
                          Report Ready
                        </span>
                      ) : docCount > 0 ? (
                        <span
                          className="chip"
                          style={{ background: '#fef3c7', color: '#b45309', fontWeight: 700 }}
                        >
                          In Progress
                        </span>
                      ) : (
                        <span
                          className="chip"
                          style={{ background: 'var(--bg)', color: 'var(--mut)', fontWeight: 700 }}
                        >
                          Draft
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Metadata Stats */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                      gap: '8px',
                      margin: '14px 0',
                      padding: '10px 12px',
                      background: 'var(--bg)',
                      borderRadius: '12px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '10.5px',
                          color: 'var(--mut)',
                          textTransform: 'uppercase',
                          fontWeight: 700,
                        }}
                      >
                        Source Pages
                      </div>
                      <div
                        style={{
                          fontSize: '15px',
                          fontWeight: 800,
                          color: 'var(--ink)',
                          marginTop: '2px',
                        }}
                      >
                        {docCount} {docCount === 1 ? 'page' : 'pages'}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: '10.5px',
                          color: 'var(--mut)',
                          textTransform: 'uppercase',
                          fontWeight: 700,
                        }}
                      >
                        Report Length
                      </div>
                      <div
                        style={{
                          fontSize: '15px',
                          fontWeight: 800,
                          color: 'var(--ink)',
                          marginTop: '2px',
                        }}
                      >
                        {pageCount > 0 ? `${pageCount} pages` : 'Pending'}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: '10.5px',
                          color: 'var(--mut)',
                          textTransform: 'uppercase',
                          fontWeight: 700,
                        }}
                      >
                        Created
                      </div>
                      <div
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 700,
                          color: 'var(--ink)',
                          marginTop: '3px',
                        }}
                      >
                        {proj.created_at
                          ? new Date(proj.created_at).toLocaleDateString()
                          : 'Recent'}
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {isActive ? (
                        <button
                          className="btn w s"
                          type="button"
                          style={{ flex: 1, minWidth: '160px' }}
                          onClick={() => {
                            if (isReady) {
                              setLogbookView('report');
                              switchTab('logbooks');
                            } else {
                              goToFlow(docCount > 0 ? 2 : 1);
                            }
                          }}
                        >
                          <span className="ms" aria-hidden="true">
                            {isReady ? 'edit_note' : 'play_arrow'}
                          </span>
                          {isReady ? 'Open & Edit Report' : 'Continue Workspace'}
                        </button>
                      ) : (
                        <button
                          className="btn o w s"
                          type="button"
                          disabled={isSwitchingProject || isSwitchingRef.current}
                          style={{ flex: 1, minWidth: '160px' }}
                          onClick={() =>
                            handleSwitchProject(proj.id, isReady ? 'report' : 'wizard')
                          }
                        >
                          <span
                            className="ms"
                            aria-hidden="true"
                            style={
                              (isSwitchingProject || isSwitchingRef.current) &&
                              (switchingProjectId === proj.id || switchingToIdRef.current === proj.id)
                                ? { animation: 'spin 0.8s linear infinite' }
                                : {}
                            }
                          >
                            {(isSwitchingProject || isSwitchingRef.current) &&
                            (switchingProjectId === proj.id || switchingToIdRef.current === proj.id)
                              ? 'sync'
                              : 'swap_horiz'}
                          </span>
                          {(isSwitchingProject || isSwitchingRef.current) &&
                          (switchingProjectId === proj.id || switchingToIdRef.current === proj.id)
                            ? 'Switching...'
                            : 'Switch to this Report'}
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn o s"
                        style={{
                          color: '#dc2626',
                          borderColor: 'rgba(220, 38, 38, 0.25)',
                          padding: '0 12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        title="Delete Report"
                        aria-label={`Delete ${proj.title || 'report'}`}
                        onClick={() => setProjectToDelete(proj)}
                      >
                        <span className="ms" aria-hidden="true" style={{ fontSize: '18px' }}>
                          delete_outline
                        </span>
                      </button>
                    </div>

                    {/* Quick export buttons when report is compiled */}
                    {isReady && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn o w s"
                          type="button"
                          style={{ flex: 1 }}
                          disabled={downloadLoading}
                          onClick={() => {
                            if (isPaid) {
                              executeRealFileDownload('PDF', proj.id);
                            } else {
                              if (!isActive) handleSwitchProject(proj.id);
                              setCheckoutModal('digital');
                            }
                          }}
                        >
                          <span
                            className="ms"
                            aria-hidden="true"
                            style={downloadLoading ? { animation: 'spin 1s linear infinite' } : {}}
                          >
                            picture_as_pdf
                          </span>
                          {isPaid ? 'Download PDF' : 'Pay & Download PDF'}
                        </button>
                        <button
                          className="btn o w s"
                          type="button"
                          style={{ flex: 1 }}
                          disabled={downloadLoading}
                          onClick={() => {
                            if (isPaid) {
                              executeRealFileDownload('Word', proj.id);
                            } else {
                              if (!isActive) handleSwitchProject(proj.id);
                              setCheckoutModal('digital');
                            }
                          }}
                        >
                          <span
                            className="ms"
                            aria-hidden="true"
                            style={downloadLoading ? { animation: 'spin 1s linear infinite' } : {}}
                          >
                            description
                          </span>
                          {isPaid ? 'Download Word' : 'Pay & Download Word'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  
}
