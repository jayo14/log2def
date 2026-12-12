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
export default function ViewSheetContent({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, activeSheet, closeSheet, details, entries, getVal, setAnswers, setDetails, setEntries, showToast, updateActiveProject, updateLogbookEntry, updateMissingInfo } = ctx;
  
    if (!activeSheet) return null;

    if (activeSheet.type === 'editWeek') {
      const entry = entries[activeSheet.index];
      return (
        <>
          <h2>Edit week {entry?.w}</h2>
          <div className="f">
            <label htmlFor="et">What your logbook says</label>
            <textarea
              id="et"
              value={entry?.t || ''}
              onChange={(e) => {
                const val = e.target.value;
                setEntries((prev) => {
                  const copy = [...prev];
                  copy[activeSheet.index] = { ...copy[activeSheet.index], t: val };
                  return copy;
                });
                const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
                if (projId && entry?.id) {
                  updateLogbookEntry(projId, entry.id, {
                    verified_text: val,
                    raw_text: val,
                  }).catch(() => {});
                }
              }}
            />
          </div>
          <button
            className="btn w"
            type="button"
            onClick={() => {
              closeSheet();
              showToast('Saved');
            }}
          >
            Save
          </button>
        </>
      );
    }

    if (activeSheet.type === 'editField') {
      const isDate = activeSheet.key === 'start' || activeSheet.key === 'end';
      const isFac = activeSheet.key === 'fac';
      const isInst = activeSheet.key === 'inst';
      return (
        <>
          <h2>{activeSheet.label}</h2>
          <div className="f">
            {isFac ? (
              <select
                id="fv"
                aria-label={activeSheet.label}
                value={getVal(activeSheet.key) || ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setDetails((prev) => ({ ...prev, [activeSheet.key]: val }));
                  setAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[activeSheet.key];
                    return copy;
                  });
                }}
              >
                {COLLEGES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : isInst ? (
              <select
                id="fv"
                aria-label={activeSheet.label}
                value={getVal(activeSheet.key) ? 'Other' : ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setDetails((prev) => ({ ...prev, [activeSheet.key]: val }));
                  setAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[activeSheet.key];
                    return copy;
                  });
                }}
              >
                {INSTITUTIONS.map((instOption) => (
                  <option key={instOption} value={instOption}>
                    {instOption}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="fv"
                aria-label={activeSheet.label}
                type={isDate ? 'date' : 'text'}
                value={getVal(activeSheet.key) || ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setDetails((prev) => ({ ...prev, [activeSheet.key]: val }));
                  setAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[activeSheet.key];
                    return copy;
                  });
                }}
              />
            )}
          </div>
          <button
            className="btn w"
            type="button"
            onClick={async () => {
              if (activeProject?.id) {
                await updateActiveProject(activeProject.id, {
                  full_name: details.name || undefined,
                  matric_number: details.matric || undefined,
                  department: details.dept || undefined,
                  faculty_school: details.fac || undefined,
                  college: details.fac || undefined,
                  degree: details.degree || undefined,
                  university_name: details.inst || undefined,
                  organization_name: details.co || undefined,
                  organization_address: details.addr || undefined,
                  industry_department: details.unit || undefined,
                  training_start_date: details.start || undefined,
                  training_end_date: details.end || undefined,
                  industry_supervisor_name: details.sup || undefined,
                  institution_supervisor_name: details.isup || undefined,
                }).catch(() => {});
                await updateMissingInfo(activeProject.id, details).catch(() => {});
              }
              closeSheet();
              showToast('Details updated and saved');
            }}
          >
            Save
          </button>
        </>
      );
    }

    if (activeSheet.type === 'editDetails') {
      return (
        <>
          <h2>Your details</h2>
          {FLD.map(([key, label]) => {
            if (key === 'fac') {
              return (
                <div key={key} className="f">
                  <label htmlFor={`d_${key}`}>{label}</label>
                  <select
                    id={`d_${key}`}
                    value={details[key] || ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      setDetails((prev) => ({ ...prev, [key]: val }));
                    }}
                  >
                    {COLLEGES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }
            if (key === 'inst') {
              return (
                <div key={key} className="f">
                  <label htmlFor={`d_${key}`}>{label}</label>
                  <select
                    id={`d_${key}`}
                    value={details[key] ? (INSTITUTIONS.includes(details[key]) ? details[key] : 'Other') : ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      setDetails((prev) => ({ ...prev, [key]: val }));
                    }}
                  >
                    {INSTITUTIONS.map((instOption) => (
                      <option key={instOption} value={instOption}>
                        {instOption}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }
            return (
              <div key={key} className="f">
                <label htmlFor={`d_${key}`}>{label}</label>
                <input
                  id={`d_${key}`}
                  type={key === 'start' || key === 'end' ? 'date' : 'text'}
                  value={details[key] || ''}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    setDetails((prev) => ({ ...prev, [key]: val }));
                  }}
                />
              </div>
            );
          })}
          <button
            className="btn w"
            type="button"
            onClick={async () => {
              if (activeProject?.id) {
                await updateActiveProject(activeProject.id, {
                  full_name: details.name || undefined,
                  matric_number: details.matric || undefined,
                  department: details.dept || undefined,
                  faculty_school: details.fac || undefined,
                  college: details.fac || undefined,
                  degree: details.degree || undefined,
                  university_name: details.inst || undefined,
                  organization_name: details.co || undefined,
                  organization_address: details.addr || undefined,
                  industry_department: details.unit || undefined,
                  training_start_date: details.start || undefined,
                  training_end_date: details.end || undefined,
                  industry_supervisor_name: details.sup || undefined,
                  institution_supervisor_name: details.isup || undefined,
                }).catch(() => {});
                await updateMissingInfo(activeProject.id, details).catch(() => {});
              }
              closeSheet();
              showToast('Details updated and saved');
            }}
          >
            Save
          </button>
        </>
      );
    }

    return null;
  
}
