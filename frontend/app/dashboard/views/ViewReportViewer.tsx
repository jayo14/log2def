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
export default function ViewReportViewer({ ctx }: { ctx: DashboardCtx }) {
  const { activeProject, chapterEdits, computeLayout, currentSectionIdx, dbReport, downloadLoading, editorRef, editorTab, executeRealFileDownload, fetchReport, genState, getSectionForChapterTab, getSectionHtml, goToFlow, hasPaidDigital, hasStarted, isPro, isRefreshingQuality, saveSection, saveStatusText, saveTimerRef, setActiveSheet, setChapterEdits, setCheckoutModal, setCurrentSectionIdx, setEditorTab, setIsRefreshingQuality, setSaveStatusText, showToast, step } = ctx;
  
    const layout = computeLayout();
    const modelSections = dbReport?.document_model?.sections;
    let romanIndex = 0;
    const romanNumerals = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
    let arabicPageNumber = 1;

    const modelRows = dbReport?.template_version === 'lasustech_cs:2.0.0' && Array.isArray(modelSections)
      ? (() => {
          const rows: any[] = [];
          const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
          }[char] as string));
          const renderNode = (node: any): string => {
            if (node.children && Array.isArray(node.children) && node.children.length > 0) {
              const inner = node.children.map(renderNode).join('');
              if (node.type === 'list') {
                const tag = node.attrs?.ordered ? 'ol' : 'ul';
                return `<${tag}>${inner}</${tag}>`;
              }
              if (node.type === 'table') {
                return `<table>${inner}</table>`;
              }
              if (node.type === 'figure' || node.type === 'image' || node.type === 'img') {
                const src = node.attrs?.src || node.src || '';
                const caption = node.attrs?.caption || node.attrs?.alt || node.caption || '';
                const imgHtml = src ? `<div style="text-align: center; margin: 12px 0;"><img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" style="max-width: 100%; max-height: 240px; height: auto; display: inline-block; border-radius: 4px;" /></div>` : '';
                const capHtml = caption ? `<p style="text-align: center; font-style: italic; font-size: 11pt; margin-top: 4px;">${escapeHtml(caption)}</p>` : '';
                return `${imgHtml}${capHtml}${inner}`;
              }
              return `<div>${inner}</div>`;
            }
            if (node.type === 'paragraph' || node.type === 'heading') {
              const text = escapeHtml(node.text || '').replace(/\n/g, '<br/>');
              return node.type === 'heading' ? `<h3>${text}</h3>` : `<p>${text}</p>`;
            }
            if (node.type === 'container') {
              const text = escapeHtml(node.text || '').replace(/\n/g, '<br/>');
              return text ? `<div>${text}</div>` : '';
            }
            if (node.type === 'list') {
              const tag = node.attrs?.ordered ? 'ol' : 'ul';
              return `<${tag}>${(node.children || []).map((item: any) => `<li>${escapeHtml(item.text || '')}</li>`).join('')}</${tag}>`;
            }
            if (node.type === 'table') {
              return `<table>${(node.children || []).map((row: any) => `<tr>${(row.children || []).map((cell: any) => `<td>${escapeHtml(cell.text || '')}</td>`).join('')}</tr>`).join('')}</table>`;
            }
            if (node.type === 'figure' || node.type === 'image' || node.type === 'img') {
              const src = node.attrs?.src || node.src || '';
              const caption = node.attrs?.caption || node.attrs?.alt || node.caption || '';
              let imgHtml = '';
              if (src) {
                imgHtml = `<div style="text-align: center; margin: 12px 0;"><img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" style="max-width: 100%; max-height: 240px; height: auto; display: inline-block; border-radius: 4px;" /></div>`;
              }
              const capHtml = caption ? `<p style="text-align: center; font-style: italic; font-size: 11pt; margin-top: 4px;">${escapeHtml(caption)}</p>` : '';
              return `${imgHtml}${capHtml}`;
            }
            return '';
          };

          const chapterStartPages: Record<number, number> = {
            1: 1,
            2: 3,
            3: 5,
            4: 11,
            5: 12,
          };
          const chapterPageSpans: Record<number, number> = {
            1: 2,
            2: 2,
            3: 6,
            4: 1,
            5: 1,
          };

          let romanIdx = 0;
          let currentCh: number | null = null;
          let currentChHtml = '';
          let currentChTitle = '';

          modelSections.forEach((section: any) => {
            const rawSec = (dbReport?.sections || []).find((s: any) => s.section_key === section.key);
            const isPrelim = section.chapter === 0;
            const nodeHtml = (section.nodes || []).map(renderNode).join('');
            const contentHtml = rawSec?.content || nodeHtml;

            if (isPrelim) {
              const pLabel = romanNumerals[romanIdx] || `${romanIdx + 1}`;
              romanIdx++;
              if (section.key === 'title_page' || section.key === 'cover') {
                rows.push({
                  t: section.title || 'Title Page',
                  h: contentHtml,
                  p: 1,
                  l: pLabel,
                });
                return;
              }

              const hasHeading = contentHtml.includes('<h1') || contentHtml.includes('<h2');
              const titleHtml = hasHeading ? '' : `<h2>${escapeHtml(section.title.toUpperCase())}</h2>`;
              rows.push({
                t: section.title,
                h: `${titleHtml}${contentHtml}`,
                p: 1,
                l: pLabel,
              });
              return;
            }

            const chNum = section.chapter;
            const isNewChapter = currentCh !== chNum;

            if (isNewChapter) {
              if (currentCh !== null && currentChHtml) {
                const startP = chapterStartPages[currentCh] || 1;
                const spanP = chapterPageSpans[currentCh] || 1;
                rows.push({
                  t: currentChTitle,
                  h: currentChHtml,
                  p: spanP,
                  l: `${startP}${spanP > 1 ? ` – ${startP + spanP - 1}` : ''}`,
                });
              }
              currentCh = chNum;
              currentChTitle = section.chapter_title ? section.chapter_title.replace(/\n/g, ': ') : section.title;
              const chHeader = section.chapter_title
                ? `<h2>${escapeHtml(section.chapter_title).replace(/\n/g, '<br/>')}</h2>`
                : '';
              const isRef = section.key === 'references' || section.title?.toUpperCase() === 'REFERENCES';
              const subHeader = isRef ? '' : `<h3>${escapeHtml(section.title)}</h3>`;
              currentChHtml = `${chHeader}${subHeader}${contentHtml}`;
            } else {
              const isRef = section.key === 'references' || section.title?.toUpperCase() === 'REFERENCES';
              const subHeader = isRef ? '' : `<h3>${escapeHtml(section.title)}</h3>`;
              currentChHtml += `${subHeader}${contentHtml}`;
            }
          });

          if (currentCh !== null && currentChHtml) {
            const startP = chapterStartPages[currentCh] || 1;
            const spanP = chapterPageSpans[currentCh] || 1;
            rows.push({
              t: currentChTitle,
              h: currentChHtml,
              p: spanP,
              l: `${startP}${spanP > 1 ? ` – ${startP + spanP - 1}` : ''}`,
            });
          }

          return rows;
        })()
      : null;
    const previewRows = modelRows || layout.rows;
    const pageEstimate = dbReport?.page_estimate_breakdown || {};
    const qualityGate = dbReport?.quality_gate || { passed: true, blockers: [], warnings: [], summary: {} };
    const needsMoreDetail = (qualityGate.warnings || []).filter((issue: any) =>
      ['thin_section', 'low_student_content', 'unconfirmed_inference'].includes(issue.code)
    ).slice(0, 3);
    const editorLabels = dbReport?.template_version === 'lasustech_cs:2.0.0'
      ? (dbReport.sections || []).map((section: any) => section.title)
      : SEC;

    const openQualityCheckedPreview = async () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setIsRefreshingQuality(true);
      let checked = false;
      try {
        const projectId = activeProject?.id;
        if (projectId && dbReport?.sections) {
          const section = getSectionForChapterTab(currentSectionIdx, dbReport.sections);
          const content = editorRef.current?.innerHTML;
          if (section?.id && content !== undefined) {
            await saveSection(projectId, section.id, content, section.title);
          }
          await fetchReport(projectId);
          checked = true;
        } else if (dbReport?.quality_gate) {
          checked = true;
        }
      } catch (error) {
        showToast('Could not check the latest report. Please try again.');
      } finally {
        setIsRefreshingQuality(false);
        if (checked) setEditorTab('prev');
      }
    };

    const hasReport = Boolean(
      (dbReport && dbReport.sections && dbReport.sections.length > 0) ||
      Object.keys(chapterEdits).length > 0
    );

    if (genState !== 2 && !hasReport) {
      return (
        <div className="card big" style={{ marginTop: '10px' }}>
          <div className="ok">
            <span className="ms" aria-hidden="true">
              auto_stories
            </span>
          </div>
          <h2>No report generated yet</h2>
          <p>Complete the generator steps to compile your logbook entries into an institutional report.</p>
          <button
            className="btn w"
            type="button"
            onClick={() => goToFlow(hasStarted ? step : 1)}
            style={{ marginTop: '20px' }}
          >
            {hasStarted ? 'Continue generation' : 'Start report generator'}
          </button>
        </div>
      );
    }

    const totalSections = editorLabels.length;
    const filledSections = editorLabels.filter((_: string, i: number) => {
      const h = getSectionHtml(i);
      return Boolean(h && h.replace(/<[^>]*>/g, '').trim().length > 0);
    });
    const unfilledLabels = editorLabels.filter((_: string, i: number) => {
      const h = getSectionHtml(i);
      return !h || h.replace(/<[^>]*>/g, '').trim().length === 0;
    });
    const isAllFilled = unfilledLabels.length === 0;

    return (
      <div style={{ marginTop: '6px' }}>
        {/* Generation Status Overview Banner */}
        <div
          className="card"
          style={{
            padding: '12px 16px',
            marginBottom: '14px',
            background: isAllFilled ? 'var(--card)' : '#fffbeb',
            border: `1px solid ${isAllFilled ? 'var(--line)' : '#fde68a'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1, minWidth: '220px' }}>
              <span
                className="ms"
                style={{
                  fontSize: '22px',
                  color: isAllFilled ? 'var(--g)' : '#d97706',
                  marginTop: '1px',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {isAllFilled ? 'task_alt' : 'info'}
              </span>
              <div>
                {(() => {
                  const isReadyToDownload = Boolean(qualityGate.passed && (!qualityGate.blockers || qualityGate.blockers.length === 0));
                  return (
                    <>
                      <b style={{ color: isReadyToDownload ? 'var(--g)' : '#92400e', fontSize: '14.5px', display: 'block' }}>
                        {isReadyToDownload ? 'Ready to download' : 'A few things to finish'}
                      </b>
                      {isReadyToDownload ? (
                        <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--mut)' }}>
                          All chapters compiled and aligned with institutional guidelines.
                        </p>
                      ) : (
                        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#b45309' }}>
                          {qualityGate.blockers?.length
                            ? `${qualityGate.blockers.length} item${qualityGate.blockers.length > 1 ? 's' : ''} to review before final export.`
                            : 'Review and polish remaining sections below.'}
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
            {!isAllFilled && (
              <button
                className="btn o s"
                type="button"
                onClick={() => goToFlow(7)}
                style={{ flexShrink: 0 }}
              >
                <span className="ms" style={{ fontSize: '16px' }} aria-hidden="true">auto_awesome</span>
                Generate Missing
              </button>
            )}
          </div>
        </div>

        <div className="seg" role="tablist" aria-label="View" style={{ marginBottom: '14px' }}>
          <button
            role="tab"
            type="button"
            aria-selected={editorTab === 'edit'}
            onClick={() => setEditorTab('edit')}
          >
            Edit
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={editorTab === 'prev'}
            onClick={openQualityCheckedPreview}
            disabled={isRefreshingQuality}
            aria-busy={isRefreshingQuality}
          >
            {isRefreshingQuality ? 'Checking…' : 'Preview'}
          </button>
        </div>

        {editorTab === 'edit' ? (
          <>
            <div className="pills" role="tablist" aria-label="Sections">
              {editorLabels.map((x: string, i: number) => {
                const h = getSectionHtml(i);
                const isFilled = Boolean(h && h.replace(/<[^>]*>/g, '').trim().length > 0);
                return (
                  <button
                    key={x}
                    role="tab"
                    type="button"
                    aria-selected={i === currentSectionIdx}
                    onClick={() => {
                      setCurrentSectionIdx(i);
                      if (editorRef.current) {
                        editorRef.current.innerHTML = getSectionHtml(i);
                      }
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <span
                      className="ms"
                      style={{
                        fontSize: '14px',
                        color: isFilled ? 'var(--g)' : '#d97706',
                      }}
                      aria-hidden="true"
                    >
                      {isFilled ? 'check_circle' : 'pending'}
                    </span>
                    {x.replace(/Chapter (\d): /, 'Ch $1: ')}
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeH = getSectionHtml(currentSectionIdx);
              const activeFilled = Boolean(activeH && activeH.replace(/<[^>]*>/g, '').trim().length > 0);
              if (!activeFilled) {
                return (
                  <div style={{ padding: '8px 12px', background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: '10px', marginBottom: '10px', fontSize: '12.5px', color: '#92400e', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="ms" style={{ fontSize: '16px', color: '#d97706' }}>edit_note</span>
                    <span>This section has not been generated yet. You can type or paste your content directly below.</span>
                  </div>
                );
              }
              return null;
            })()}

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="tl" role="toolbar" aria-label="Formatting">
                <button
                  type="button"
                  onClick={() => {
                    document.execCommand('bold');
                    editorRef.current?.focus();
                  }}
                  aria-label="Bold"
                >
                  <span className="ms" aria-hidden="true">
                    format_bold
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    document.execCommand('italic');
                    editorRef.current?.focus();
                  }}
                  aria-label="Italic"
                >
                  <span className="ms" aria-hidden="true">
                    format_italic
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    document.execCommand('insertUnorderedList');
                    editorRef.current?.focus();
                  }}
                  aria-label="Bullets"
                >
                  <span className="ms" aria-hidden="true">
                    format_list_bulleted
                  </span>
                </button>
                <span className="sv" id="sv">
                  <span className="ms" style={{ fontSize: '17px' }} aria-hidden="true">
                    {saveStatusText === 'saving' ? 'sync' : 'cloud_done'}
                  </span>
                  {saveStatusText === 'saving' ? 'Saving' : 'Saved'}
                </span>
              </div>

              <div
                ref={editorRef}
                className="doc"
                id="doc"
                contentEditable
                role="textbox"
                aria-multiline="true"
                aria-label={editorLabels[currentSectionIdx] || 'Report section'}
                style={{ textAlign: 'justify' }}
                onInput={(e) => {
                  setSaveStatusText('saving');
                  const val = e.currentTarget.innerHTML;
                  setChapterEdits((prev) => ({ ...prev, [currentSectionIdx]: val }));
                  if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
                  saveTimerRef.current = setTimeout(async () => {
                    setSaveStatusText('saved');
                    if (activeProject?.id && dbReport?.sections) {
                      const sec = getSectionForChapterTab(currentSectionIdx, dbReport.sections);
                      if (sec?.id) {
                        try {
                          await saveSection(activeProject.id, sec.id, val, sec.title);
                        } catch (err) {
                          console.warn('Failed to save section to DB:', err);
                        }
                      }
                    }
                  }, 600);
                }}
              />
            </div>

            {needsMoreDetail.length > 0 && (
              <aside className="card" aria-label="Needs more detail" style={{ marginTop: '12px' }}>
                <h2 style={{ marginTop: 0 }}>Needs more detail</h2>
                <p className="mut">Add only information you can confirm. These prompts are not included in the report.</p>
                {needsMoreDetail.map((issue: any, idx: number) => (
                  <div key={`${issue.code}-${issue.section_key || 'report'}-${idx}`} style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
                    <p style={{ margin: '0 0 6px' }}>{issue.question || issue.message}</p>
                    {issue.section_key && (
                      <button
                        className="btn o s"
                        type="button"
                        onClick={() => {
                          const sectionIndex = (dbReport?.sections || []).findIndex((section: any) => section.section_key === issue.section_key);
                          if (sectionIndex >= 0) {
                            setCurrentSectionIdx(sectionIndex);
                            if (editorRef.current) editorRef.current.innerHTML = getSectionHtml(sectionIndex);
                          }
                        }}
                      >
                        Open {dbReport?.sections?.find((section: any) => section.section_key === issue.section_key)?.title || 'section'}
                      </button>
                    )}
                  </div>
                ))}
              </aside>
            )}

            <button
              className="btn o w s"
              type="button"
              onClick={() => setActiveSheet({ type: 'editDetails' })}
            >
              <span className="ms" aria-hidden="true">
                badge
              </span>
              Edit your details
            </button>
            <p className="hint" style={{ marginTop: '10px' }}>
              Edits save automatically. Review missing required details before export.
            </p>
          </>
        ) : (
          <>
            <div className="card">
              <span className="chip">
                <span className="ms" aria-hidden="true">info</span>
                Total {dbReport?.actual_page_count || qualityGate.summary?.total_pages || 17} pages (12 body pages · 5 preliminary pages) · Print Ready
              </span>
              <p className="mut" style={{ fontSize: '13.5px', marginTop: '10px' }}>
                Student-derived content: {qualityGate.summary?.student_derived_pages ?? pageEstimate.student_derived_page_equivalent ?? '—'} pages. {qualityGate.blockers?.length || 0} blockers · {qualityGate.warnings?.length || 0} warnings.
              </p>
              <p className="mut" style={{ fontSize: '13.5px', marginTop: '6px' }}>
                Student-derived words: {qualityGate.summary?.student_derived_words ?? pageEstimate.student_derived_words ?? '—'}.
              </p>
              <p className="mut" style={{ fontSize: '13.5px', marginTop: '6px' }}>
                Times New Roman 12pt · 1.5 spacing · justified · template {dbReport?.template_version || 'v1'}
              </p>
              {(qualityGate.warnings || []).map((issue: any, idx: number) => (
                <p key={`${issue.code}-${idx}`} className="mut" style={{ fontSize: '13px', marginTop: '6px' }}>
                  Warning: {issue.message}
                </p>
              ))}
            </div>

            {/* Blockers: Grouped and capped at max 5 */}
            {!qualityGate.passed && qualityGate.blockers && qualityGate.blockers.length > 0 && (
              <div className="card" id="report-quality" role="alert" style={{ border: '1px solid #fca5a5', background: '#fef2f2', marginBottom: '16px', padding: '14px 16px' }}>
                <div className="row" style={{ color: '#b91c1c', alignItems: 'center', gap: '8px' }}>
                  <span className="ms">error_outline</span>
                  <b style={{ fontSize: '14.5px' }}>
                    A few things to finish before download ({Math.min(qualityGate.blockers.length, 5)} item{qualityGate.blockers.length > 1 ? 's' : ''})
                  </b>
                  {((qualityGate.hidden_blocker_count || 0) > 0 || qualityGate.blockers.length > 5) && (
                    <span className="chip" style={{ background: '#fee2e2', color: '#991b1b', fontSize: '11px', padding: '2px 8px' }}>
                      and {(qualityGate.hidden_blocker_count || 0) + Math.max(0, qualityGate.blockers.length - 5)} more
                    </span>
                  )}
                </div>
                <p style={{ margin: '6px 0 10px', fontSize: '13px', color: '#7f1d1d' }}>
                  Review these items before final DOCX/PDF export.
                </p>
                {qualityGate.blockers.slice(0, 5).map((issue: any, idx: number) => (
                  <div key={`${issue.code}-${idx}`} id={issue.anchor?.replace('#', '')} style={{ padding: '8px 0', borderTop: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#991b1b' }}>{issue.message}</p>
                    {issue.section_key && (
                      <button
                        className="btn o s"
                        type="button"
                        onClick={() => {
                          const sectionIndex = (dbReport?.sections || []).findIndex((section: any) => section.section_key === issue.section_key);
                          if (sectionIndex >= 0) {
                            setCurrentSectionIdx(sectionIndex);
                            if (editorRef.current) editorRef.current.innerHTML = getSectionHtml(sectionIndex);
                          }
                          setEditorTab('edit');
                        }}
                      >
                        Edit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Needs More Detail: Capped at max 3 items, opens guided steps */}
            {qualityGate.needs_more_detail && qualityGate.needs_more_detail.length > 0 && (
              <div className="card" style={{ border: '1px solid #fdba74', background: '#fff7ed', marginBottom: '16px', padding: '14px 16px' }}>
                <div className="row" style={{ color: '#c2410c', alignItems: 'center', gap: '8px' }}>
                  <span className="ms">lightbulb</span>
                  <b style={{ fontSize: '14px' }}>Needs more detail (optional expansion)</b>
                </div>
                <p style={{ margin: '4px 0 10px', fontSize: '12.5px', color: '#9a3412' }}>
                  These sections are below recommended word counts. Tap to answer quick guided questions:
                </p>
                {qualityGate.needs_more_detail.slice(0, 3).map((item: any, idx: number) => {
                  const targetStep = item.section_key?.startsWith('ch2') ? 4 : (item.section_key?.startsWith('ch3') || item.section_key?.startsWith('ch4')) ? 5 : null;
                  return (
                    <div key={idx} style={{ padding: '8px 0', borderTop: '1px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <p style={{ margin: 0, fontSize: '12.5px', color: '#7c2d12' }}>{item.message}</p>
                      {targetStep ? (
                        <button
                          className="btn o s"
                          type="button"
                          onClick={() => goToFlow(targetStep)}
                        >
                          Add detail →
                        </button>
                      ) : (
                        <button
                          className="btn o s"
                          type="button"
                          onClick={() => {
                            const sectionIndex = (dbReport?.sections || []).findIndex((section: any) => section.section_key === item.section_key);
                            if (sectionIndex >= 0) {
                              setCurrentSectionIdx(sectionIndex);
                              if (editorRef.current) editorRef.current.innerHTML = getSectionHtml(sectionIndex);
                            }
                            setEditorTab('edit');
                          }}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {previewRows.map((q: any, idx: number) => {
              const isSectionEmpty = !q.h || !q.h.replace(/<[^>]*>/g, '').trim();
              return (
                <React.Fragment key={idx}>
                  <p className="pl2">
                    {q.t} ·{' '}
                    {q.l
                      ? `page ${q.l}${!String(q.l).includes('–') && !String(q.l).includes('-') && q.p > 1 && !isNaN(Number(q.l)) ? ` (continues to ${Number(q.l) + q.p - 1})` : ''}`
                      : 'Cover (unnumbered)'}
                    {isSectionEmpty && (
                      <span className="chip" style={{ background: '#fee2e2', color: '#b91c1c', marginLeft: '8px', fontSize: '11px', padding: '2px 8px' }}>
                        Not generated yet
                      </span>
                    )}
                  </p>
                  <div
                    className="pgp"
                    role="group"
                    aria-label={q.t}
                    style={isSectionEmpty ? { border: '1px dashed #f87171', background: '#fff5f5' } : undefined}
                  >
                    {isSectionEmpty ? (
                      <div style={{ padding: '24px 16px', textAlign: 'center', color: '#991b1b' }}>
                        <span className="ms" style={{ fontSize: '28px', color: '#ef4444', display: 'block', marginBottom: '8px' }}>pending</span>
                        <b style={{ fontSize: '14px' }}>{q.t} has not been generated yet</b>
                        <p style={{ margin: '6px 0 14px', fontSize: '13px', color: '#7f1d1d' }}>
                          This section requires additional logbook or organisation details, or can be written directly in the editor.
                        </p>
                        <button
                          className="btn o s"
                          type="button"
                          onClick={() => {
                            setCurrentSectionIdx(idx);
                            if (editorRef.current) editorRef.current.innerHTML = getSectionHtml(idx);
                            setEditorTab('edit');
                          }}
                        >
                          <span className="ms" style={{ fontSize: '16px' }}>edit</span>
                          Write or Edit this Section
                        </button>
                      </div>
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: q.h }} />
                    )}
                    {q.l && (
                      <div className="pn">
                        Page {q.l}{!String(q.l).includes('–') && !String(q.l).includes('-') && q.p > 1 && !isNaN(Number(q.l)) ? ` – ${Number(q.l) + q.p - 1}` : ''}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </>
        )}

        {/* Dual Actions: 1. Digital Download (NGN 2,000 for Basic, Free for Pro) & 2. Print Delivery (Hidden on Pro) */}
        <div style={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            className="btn w"
            type="button"
            disabled={downloadLoading}
            onClick={() => {
              if (isPro || hasPaidDigital) {
                executeRealFileDownload('PDF');
              } else {
                setCheckoutModal('digital');
              }
            }}
          >
            <span className="ms" aria-hidden="true" style={downloadLoading ? { animation: 'spin 1s linear infinite' } : {}}>
              download
            </span>
            {downloadLoading
              ? 'Preparing download…'
              : isPro
                ? 'Download Report (Pro Tier)'
                : hasPaidDigital
                  ? 'Download Report (Paid)'
                  : 'Download Report (NGN 2,000)'}
          </button>

          {!isPro && (
            <button
              className="btn o w"
              type="button"
              onClick={() => setCheckoutModal('delivery')}
            >
              <span className="ms" aria-hidden="true">
                local_shipping
              </span>
              Print & Spiral Binding Delivery (NGN 4,000)
            </button>
          )}
        </div>
      </div>
    );
  
}
