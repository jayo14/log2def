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
export default function ViewCreateReportModal({ ctx }: { ctx: DashboardCtx }) {
  const { createProject, goToFlow, isCreatingReport, loadProjectWorkspace, projects, setIsCreateReportModalOpen, setIsCreatingReport, showToast } = ctx;
  
  return (
    <div id="create-report-modal">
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
        onClick={() => !isCreatingReport && setIsCreateReportModalOpen(false)}
      />
      <div
        className="sht"
        role="dialog"
        aria-modal="true"
        aria-label="Create Technical Report"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 81,
          background: 'var(--paper)',
          borderRadius: '32px 32px 0 0',
          padding: '12px 20px calc(24px + var(--sb))',
          maxHeight: '92%',
          overflowY: 'auto',
          boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.25)',
          animation: 'up 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        <div className="hd" />
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '10px',
          }}
        >
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--ink)' }}>
              Create Technical Report
            </h2>
            <p style={{ fontSize: '12.5px', color: 'var(--mut)', margin: '4px 0 0', lineHeight: 1.4 }}>
              Set up a distinct report for yourself or for another student.
            </p>
          </div>
          <button
            type="button"
            className="ib"
            disabled={isCreatingReport}
            onClick={() => setIsCreateReportModalOpen(false)}
            aria-label="Close dialog"
            style={{ flexShrink: 0 }}
          >
            <span className="ms">close</span>
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const formData = new FormData(form);
            const fullName = (formData.get('fullName') as string)?.trim() || '';
            const matric = (formData.get('matric') as string)?.trim() || '';
            const university =
              (formData.get('university') as string)?.trim() ||
              'Lagos State University of Science and Technology';
            const faculty = (formData.get('faculty') as string)?.trim() || 'College of Basic Science';
            const dept = (formData.get('dept') as string)?.trim() || '';
            const orgName = (formData.get('orgName') as string)?.trim() || '';
            const title =
              (formData.get('title') as string)?.trim() ||
              (fullName ? `SIWES Report - ${fullName}` : `SIWES Technical Report #${projects.length + 1}`);

            setIsCreatingReport(true);
            try {
              const newProj = await createProject({
                title,
                full_name: fullName,
                matric_number: matric,
                university_name: university,
                faculty_school: faculty,
                college: faculty,
                department: dept,
                organization_name: orgName,
              });
              setIsCreateReportModalOpen(false);
              showToast(`New report created${fullName ? ` for ${fullName}` : ''}!`);
              await loadProjectWorkspace(newProj.id, { targetStep: 1 });
              goToFlow(1);
            } catch (err: any) {
              showToast(err.message || 'Failed to create report');
            } finally {
              setIsCreatingReport(false);
            }
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '12px',
              background: 'rgba(6, 107, 77, 0.06)',
              border: '1px solid rgba(6, 107, 77, 0.18)',
              marginBottom: '14px',
              fontSize: '12.5px',
              color: 'var(--gd)',
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            💡 You can manage reports for different students on this account. Each report is completely separate with its own student particulars, logbook scans, and compiled document.
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>
              Student / Candidate Full Name <em>*</em>
            </label>
            <input
              name="fullName"
              type="text"
              required
              placeholder="e.g. Babatunde Fashola"
              autoFocus
            />
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>
              Matriculation / Student ID Number
            </label>
            <input
              name="matric"
              type="text"
              placeholder="e.g. 210591001"
            />
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>Institution / University</label>
            <select
              name="university"
              defaultValue="Lagos State University of Science and Technology"
            >
              {INSTITUTIONS.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>Faculty / College</label>
            <select name="faculty" defaultValue="College of Basic Science">
              {COLLEGES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>Department / Course of Study</label>
            <input
              name="dept"
              type="text"
              placeholder="e.g. Computer Science"
            />
          </div>

          <div className="f" style={{ marginBottom: '14px' }}>
            <label>Company / Placement Organization</label>
            <input
              name="orgName"
              type="text"
              placeholder="e.g. MainOne Cables, Chevron Nigeria"
            />
          </div>

          <div className="f" style={{ marginBottom: '18px' }}>
            <label>Report Title / Reference</label>
            <input
              name="title"
              type="text"
              defaultValue={`SIWES Technical Report ${
                projects.length > 0 ? `#${projects.length + 1}` : ''
              }`}
              placeholder="e.g. SIWES Report - Software Engineering"
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '6px' }}>
            <button
              type="button"
              className="btn o s"
              disabled={isCreatingReport}
              onClick={() => setIsCreateReportModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn s"
              disabled={isCreatingReport}
              style={{
                background: 'var(--g)',
                color: '#fff',
                border: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isCreatingReport ? (
                <>
                  <span className="ms" style={{ animation: 'spin 1s linear infinite' }}>
                    sync
                  </span>
                  Creating...
                </>
              ) : (
                <>
                  <span className="ms">rocket_launch</span>
                  Start Technical Report
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

}
