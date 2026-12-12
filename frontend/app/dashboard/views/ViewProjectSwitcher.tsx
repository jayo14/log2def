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
export default function ViewProjectSwitcher({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, handleSwitchProject, isProjectDropdownOpen, isSwitchingProject, isSwitchingRef, projectSearchQuery, projects, setIsCreateReportModalOpen, setIsProjectDropdownOpen, setProjectSearchQuery, switchTab, switchingProjectId, switchingToIdRef } = ctx;
  
    const isCurrentlySwitching = isSwitchingProject || isSwitchingRef.current;
    const currentActiveId = activeProject?.id;

    // Filter projects based on projectSearchQuery
    const query = projectSearchQuery.trim().toLowerCase();
    const filteredProjects = projects.filter((p) => {
      if (!query) return true;
      const titleMatch = (p.title || '').toLowerCase().includes(query);
      const nameMatch = (p.full_name || '').toLowerCase().includes(query);
      const matricMatch = (p.matric_number || '').toLowerCase().includes(query);
      const orgMatch = (p.organization_name || '').toLowerCase().includes(query);
      return titleMatch || nameMatch || matricMatch || orgMatch;
    });

    const activeTitle = activeProject?.full_name
      ? `${activeProject.title || 'SIWES Report'} · ${activeProject.full_name}`
      : activeProject?.title || 'SIWES Technical Report';

    const isPaidActive =
      activeProject?.is_paid ||
      (activeProject?.payment_orders &&
        activeProject.payment_orders.some((po: any) => po.status === 'paid'));
    const isReadyActive = activeProject?.report_status === 'ready';

    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        {/* Trigger Button */}
        <button
          type="button"
          onClick={() => {
            setIsProjectDropdownOpen((prev) => {
              if (!prev) setProjectSearchQuery('');
              return !prev;
            });
          }}
          disabled={isCurrentlySwitching}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            maxWidth: 'clamp(180px, 32vw, 300px)',
            padding: '5px 12px',
            borderRadius: '20px',
            background: isCurrentlySwitching ? 'rgba(6, 107, 77, 0.04)' : 'rgba(6, 107, 77, 0.08)',
            border: '1px solid rgba(6, 107, 77, 0.18)',
            color: 'var(--ink)',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: isCurrentlySwitching ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          }}
          aria-expanded={isProjectDropdownOpen}
          aria-haspopup="dialog"
          aria-label="Switch Technical Report"
        >
          {isCurrentlySwitching ? (
            <span
              className="ms"
              style={{
                fontSize: '16px',
                color: 'var(--g)',
                animation: 'spin 0.8s linear infinite',
              }}
            >
              sync
            </span>
          ) : (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: isPaidActive ? '#066b4d' : isReadyActive ? '#0fa37a' : 'rgba(6, 107, 77, 0.2)',
                color: '#fff',
                fontSize: '11px',
                flexShrink: 0,
              }}
            >
              <span className="ms" style={{ fontSize: '13px' }}>
                folder
              </span>
            </span>
          )}

          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
              textAlign: 'left',
            }}
          >
            {isCurrentlySwitching ? 'Switching report...' : activeTitle}
          </span>

          <span
            className="ms"
            style={{
              fontSize: '16px',
              color: 'var(--mut)',
              transition: 'transform 0.2s ease',
              transform: isProjectDropdownOpen ? 'rotate(180deg)' : 'none',
              flexShrink: 0,
            }}
          >
            expand_more
          </span>
        </button>

        {isProjectDropdownOpen && (
          <>
            {/* Backdrop overlay */}
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 998,
                background: 'rgba(0,0,0,0.15)',
              }}
              onClick={() => setIsProjectDropdownOpen(false)}
            />

            {/* Dropdown panel */}
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '360px',
                maxWidth: 'calc(100vw - 24px)',
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 16px 40px -8px rgba(15, 23, 41, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.08)',
                zIndex: 999,
                overflow: 'hidden',
                textAlign: 'left',
                animation: 'fade 0.18s ease-out',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--line)',
                  background: '#faf9f5',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: 'var(--ink)',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Switch Report
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--gd)',
                      background: 'rgba(6, 107, 77, 0.1)',
                      padding: '2px 8px',
                      borderRadius: '10px',
                    }}
                  >
                    {projects.length} {projects.length === 1 ? 'report' : 'reports'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsProjectDropdownOpen(false);
                    switchTab('reports');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--gd)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: '2px 6px',
                    borderRadius: '6px',
                  }}
                >
                  Manage
                </button>
              </div>

              {/* Search input (shown when >= 2 projects) */}
              {projects.length >= 2 && (
                <div
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid var(--line)',
                    background: '#fff',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'var(--paper, #f8f6f1)',
                      borderRadius: '8px',
                      padding: '4px 10px',
                      border: '1px solid var(--line)',
                    }}
                  >
                    <span className="ms" style={{ fontSize: '16px', color: 'var(--mut)' }}>
                      search
                    </span>
                    <input
                      type="text"
                      placeholder="Search reports or students..."
                      value={projectSearchQuery}
                      onChange={(e) => setProjectSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'transparent',
                        fontSize: '12.5px',
                        color: 'var(--ink)',
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
                      autoFocus={projects.length > 3}
                    />
                    {projectSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setProjectSearchQuery('')}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--mut)',
                          padding: 0,
                          display: 'flex',
                        }}
                      >
                        <span className="ms" style={{ fontSize: '15px' }}>
                          close
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Projects List */}
              <div
                style={{
                  maxHeight: '260px',
                  overflowY: 'auto',
                }}
              >
                {filteredProjects.length === 0 ? (
                  <div
                    style={{
                      padding: '24px 16px',
                      textAlign: 'center',
                      color: 'var(--mut)',
                      fontSize: '13px',
                    }}
                  >
                    <span
                      className="ms"
                      style={{ fontSize: '28px', color: '#c4bfb2', display: 'block', marginBottom: '4px' }}
                    >
                      search_off
                    </span>
                    No reports match &ldquo;{projectSearchQuery}&rdquo;
                  </div>
                ) : (
                  filteredProjects.map((proj) => {
                    const isActive = proj.id === currentActiveId;
                    const isTargetLoading =
                      isCurrentlySwitching &&
                      (switchingProjectId === proj.id || switchingToIdRef.current === proj.id);
                    const isPaid =
                      proj.is_paid ||
                      (proj.payment_orders &&
                        proj.payment_orders.some((po: any) => po.status === 'paid'));
                    const statusLabel = isPaid
                      ? 'Paid & Ready'
                      : proj.report_status === 'ready'
                      ? 'Report Ready'
                      : (proj.source_documents?.length || 0) > 0
                      ? `${proj.source_documents.length} pages`
                      : 'Draft';

                    return (
                      <button
                        key={proj.id}
                        type="button"
                        disabled={isCurrentlySwitching}
                        onClick={() => {
                          if (isCurrentlySwitching) return;
                          setIsProjectDropdownOpen(false);
                          if (!isActive) {
                            handleSwitchProject(proj.id);
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          padding: '11px 16px',
                          background: isActive
                            ? 'rgba(6, 107, 77, 0.07)'
                            : isTargetLoading
                            ? 'rgba(6, 107, 77, 0.03)'
                            : 'transparent',
                          border: 'none',
                          borderLeft: isActive ? '3px solid var(--g)' : '3px solid transparent',
                          borderBottom: '1px solid var(--line)',
                          cursor: isCurrentlySwitching ? 'wait' : 'pointer',
                          textAlign: 'left',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1, paddingRight: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div
                              style={{
                                fontSize: '13.5px',
                                fontWeight: isActive ? 800 : 600,
                                color: 'var(--ink)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {proj.title || 'SIWES Technical Report'}
                            </div>
                            {isActive && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  background: 'var(--g)',
                                  color: '#fff',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.02em',
                                  flexShrink: 0,
                                }}
                              >
                                Current
                              </span>
                            )}
                          </div>

                          {proj.full_name && (
                            <div
                              style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: 'var(--gd)',
                                marginTop: '2px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              👤 {proj.full_name}
                              {proj.matric_number ? ` · ${proj.matric_number}` : ''}
                            </div>
                          )}

                          <div
                            style={{
                              fontSize: '11.5px',
                              color: 'var(--mut)',
                              marginTop: '2px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span>{proj.organization_name || 'No company'}</span>
                            <span>•</span>
                            <span
                              style={{
                                color: isPaid
                                  ? '#066b4d'
                                  : proj.report_status === 'ready'
                                  ? '#0284c7'
                                  : 'inherit',
                                fontWeight: isPaid || proj.report_status === 'ready' ? 700 : 500,
                              }}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>

                        {/* Right side status / spinner */}
                        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                          {isTargetLoading ? (
                            <span
                              className="ms"
                              style={{
                                color: 'var(--g)',
                                fontSize: '18px',
                                animation: 'spin 0.8s linear infinite',
                              }}
                            >
                              sync
                            </span>
                          ) : isActive ? (
                            <span
                              className="ms"
                              style={{
                                color: 'var(--g)',
                                fontSize: '20px',
                              }}
                            >
                              check_circle
                            </span>
                          ) : (
                            <span
                              className="ms"
                              style={{
                                color: 'var(--mut)',
                                fontSize: '18px',
                                opacity: 0.5,
                              }}
                            >
                              arrow_forward
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div
                style={{
                  padding: '10px 14px',
                  background: '#faf9f5',
                  borderTop: '1px solid var(--line)',
                }}
              >
                <button
                  type="button"
                  disabled={isCurrentlySwitching}
                  onClick={() => {
                    setIsProjectDropdownOpen(false);
                    setIsCreateReportModalOpen(true);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    width: '100%',
                    padding: '9px 14px',
                    borderRadius: '10px',
                    background: 'var(--g)',
                    color: '#fff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: isCurrentlySwitching ? 'wait' : 'pointer',
                    boxShadow: '0 2px 6px rgba(6, 107, 77, 0.25)',
                    transition: 'background 0.15s ease',
                  }}
                >
                  <span className="ms" style={{ fontSize: '16px' }}>
                    add
                  </span>
                  Create New Report
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  
}
