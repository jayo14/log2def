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
export default function ViewStep3({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, createLogbookEntry, ensureActiveProject, entries, pages, readProgress, reading, setActiveSheet, setEntries, showToast, startReading, updateLogbookEntry } = ctx;
  
    if (reading) {
      const n = Math.max(pages.length, 1);
      return (
        <div className="view" id="step-3">
          <div className="card big">
            <div className="ok">
              <span className="ms" aria-hidden="true">
                auto_stories
              </span>
            </div>
            <h2 id="wh" tabIndex={-1}>
              Reading your logbook
            </h2>
            <p>
              Page {Math.min(readProgress + 1, n)} of {n}
            </p>
            <div
              className="pb"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={n}
              aria-valuenow={readProgress}
              aria-label="Reading progress"
              style={{ marginTop: '20px' }}
            >
              <i
                style={{
                  animation: 'none',
                  width: `${(readProgress / n) * 100}%`,
                  transition: 'width .3s',
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    const un = entries.filter((e) => e.u && !e.ok);
    const rest = entries.filter((e) => !(e.u && !e.ok));

    return (
      <div className="view" id="step-3">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <h1 className="wt" id="wh" tabIndex={-1}>
              Check what we read
            </h1>
            <p className="wd">{entries.length} entries found</p>
          </div>
          <button
            type="button"
            className="btn o s"
            onClick={() => startReading(true)}
            title="Re-analyze uploaded pages with AI OCR"
            style={{ fontSize: '12px', padding: '6px 12px', borderRadius: '20px', gap: '4px', flexShrink: 0, marginTop: '8px' }}
          >
            <span className="ms" style={{ fontSize: '16px', color: 'var(--g)' }}>
              auto_awesome
            </span>
            Re-read with OCR
          </button>
        </div>

        {un.length > 0 ? (
          <>
            <p className="gt">UNCLEAR READINGS ({un.length})</p>
            {un.map((e) => {
              const i = entries.indexOf(e);
              return (
                <div key={i} className="card">
                  <div className="row sb">
                    <b>Week {e.w}</b>
                    <span className="chip w">
                      <span className="ms" aria-hidden="true">
                        warning
                      </span>
                      Unclear
                    </span>
                  </div>
                  <div className="f" style={{ margin: '10px 0 8px' }}>
                    <label htmlFor={`e${i}`} className="sr-only" style={{ display: 'none' }}>
                      Week {e.w} text
                    </label>
                    <textarea
                      id={`e${i}`}
                      value={e.t}
                      onChange={(ev) => {
                        const val = ev.target.value;
                        setEntries((prev) => {
                          const copy = [...prev];
                          copy[i] = { ...copy[i], t: val };
                          return copy;
                        });
                        const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
                        if (projId && e.id) {
                          updateLogbookEntry(projId, e.id, {
                            verified_text: val,
                            raw_text: val,
                          }).catch(() => {});
                        }
                      }}
                      style={{ minHeight: '84px', fontSize: '16px', borderRadius: '16px' }}
                    />
                  </div>
                  <p className="hint" style={{ margin: '0 0 12px' }}>
                    Unsure about “{e.ph}”
                  </p>
                  <button
                    className="btn w s"
                    type="button"
                    onClick={() => {
                      setEntries((prev) => {
                        const copy = [...prev];
                        copy[i] = { ...copy[i], ok: 1, u: 0 };
                        return copy;
                      });
                      const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
                      if (projId && e.id) {
                        updateLogbookEntry(projId, e.id, {
                          is_verified: true,
                          is_flagged: false,
                        }).catch(() => {});
                      }
                    }}
                  >
                    <span className="ms" aria-hidden="true">
                      check
                    </span>
                    Looks right
                  </button>
                </div>
              );
            })}
          </>
        ) : (
          <div className="card" style={{ background: 'var(--mint)', boxShadow: 'none' }}>
            <div className="row">
              <span className="ms" style={{ color: 'var(--g)', fontSize: '28px' }} aria-hidden="true">
                check_circle
              </span>
              <b>All unclear readings confirmed</b>
            </div>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="card big" style={{ margin: '14px 0' }}>
            <div className="ok">
              <span className="ms" aria-hidden="true">
                event_note
              </span>
            </div>
            <h2>No entries recorded yet</h2>
            <p>
              {pages.length > 0
                ? `${pages.length} page${pages.length > 1 ? 's' : ''} uploaded. If your pages contain handwritten weekly logs, tap Re-read with OCR to extract them automatically, or add an entry below.`
                : 'Upload your logbook pages or add a weekly activity directly to the database.'}
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {pages.length > 0 && (
                <button
                  className="btn o s"
                  type="button"
                  onClick={() => startReading(true)}
                  style={{ borderRadius: '20px', gap: '6px' }}
                >
                  <span className="ms" aria-hidden="true" style={{ color: 'var(--g)' }}>
                    auto_awesome
                  </span>
                  Re-read with OCR
                </button>
              )}
              <button
                className="btn w s"
                type="button"
                onClick={async () => {
                  let projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
                  if (!projId) {
                    const ensured = await ensureActiveProject().catch(() => null);
                    projId = ensured?.id;
                  }
                  if (projId) {
                    try {
                      const newEntry = await createLogbookEntry(projId, {
                        week_number: 1,
                        verified_text: 'Completed introductory departmental orientation and engineering workstation configuration.',
                        technical_area: 'Engineering Practice',
                        tools_used: 'Workstation, Git, Terminal',
                        is_verified: true,
                      });
                      setEntries([
                        {
                          id: newEntry.id,
                          w: newEntry.week_number || 1,
                          t: newEntry.verified_text || newEntry.raw_text || '',
                          area: newEntry.technical_area || 'Engineering Practice',
                          tools: newEntry.tools_used || '',
                          ok: 1,
                          u: 0,
                        },
                      ]);
                      showToast('Week 1 entry created in database');
                      setActiveSheet({ type: 'editWeek', index: 0 });
                    } catch (err: any) {
                      showToast(err.message || 'Failed to create entry');
                    }
                  }
                }}
                style={{ borderRadius: '20px', gap: '6px' }}
              >
                <span className="ms" aria-hidden="true">
                  add
                </span>
                Add Week 1 Entry
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="gt">ALL ENTRIES ({entries.length})</p>
            <div className="card" style={{ padding: '4px 16px' }}>
              {rest.map((e) => {
                const i = entries.indexOf(e);
                return (
                  <div key={i} className="en">
                    <div style={{ flex: 1 }}>
                      <small>WEEK {e.w}</small>
                      <p>{e.t}</p>
                      <div className="row" style={{ marginTop: '6px', gap: '6px', flexWrap: 'wrap' }}>
                        <span className="chip">
                          <span className="ms" aria-hidden="true">
                            menu_book
                          </span>
                          Recorded
                        </span>
                        <span className="chip" style={{ background: '#e6ecff', color: '#1d3fbf' }}>
                          <span className="ms" aria-hidden="true">
                            lightbulb
                          </span>
                          Inferred: {e.area}
                        </span>
                      </div>
                    </div>
                    <button
                      className="tx"
                      type="button"
                      onClick={() => setActiveSheet({ type: 'editWeek', index: i })}
                    >
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              className="btn o w s"
              type="button"
              onClick={async () => {
                let projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
                if (!projId) {
                  const ensured = await ensureActiveProject().catch(() => null);
                  projId = ensured?.id;
                }
                if (projId) {
                  try {
                    const nextWeek = entries.length + 1;
                    const newEntry = await createLogbookEntry(projId, {
                      week_number: nextWeek,
                      verified_text: `Week ${nextWeek} technical tasks, system implementation, and supervisory review.`,
                      technical_area: 'Engineering Practice',
                      tools_used: 'Engineering Tools',
                      is_verified: true,
                    });
                    setEntries((prev) => [
                      ...prev,
                      {
                        id: newEntry.id,
                        w: nextWeek,
                        t: newEntry.verified_text || '',
                        area: newEntry.technical_area || 'Engineering Practice',
                        tools: newEntry.tools_used || '',
                        ok: 1,
                        u: 0,
                      },
                    ]);
                    showToast(`Week ${nextWeek} entry added`);
                  } catch (err: any) {
                    showToast(err.message || 'Failed to add entry');
                  }
                }
              }}
              style={{ marginTop: '12px' }}
            >
              <span className="ms" aria-hidden="true">
                add
              </span>
              Add another week
            </button>
          </>
        )}
      </div>
    );
  
}
