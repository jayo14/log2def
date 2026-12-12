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
export default function ViewStepOrganisation({ ctx }: { ctx: DashboardCtx }) {
  const { autoSaveStatus, computeOrganogramTree, customTreeText, details, headTitle, isEditingTree, newUnitInput, orgNotSure, orgObjectives, orgPasteMode, orgPasteText, orgScreen, orgUnits, orgWhat, orgWhen, orgWhere, saveStep4Data, scrRef, setCustomTreeText, setHeadTitle, setIsEditingTree, setNewUnitInput, setOrgNotSure, setOrgObjectives, setOrgPasteMode, setOrgPasteText, setOrgScreen, setOrgUnits, setOrgWhat, setOrgWhen, setOrgWhere, setStudentUnit, setSupervisorTitle, showToast, studentUnit, supervisorTitle, trackWizardEvent } = ctx;
  
    const orgName = details.co?.trim() || 'your organisation';

    const saveOrgScreen = async (nextScreen: 1 | 2 | 3 | 4) => {
      await saveStep4Data();
      trackWizardEvent('step4_organisation', `screen_${orgScreen}`, 'screen_completed');
      setOrgScreen(nextScreen);
      if (scrRef.current) scrRef.current.scrollTop = 0;
    };

    const treeToShow = isEditingTree ? customTreeText : computeOrganogramTree(headTitle, orgUnits, studentUnit, supervisorTitle);

    return (
      <div className="view" id="step-4-org">
        {/* Step indicator header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--g)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              About {orgName} · Screen {orgScreen} of 4
            </span>
            {autoSaveStatus === 'saving' && (
              <span style={{ fontSize: '11px', color: 'var(--mut)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <span className="ms" style={{ fontSize: '13px', animation: 'spin 1s linear infinite' }}>sync</span> Saving...
              </span>
            )}
            {autoSaveStatus === 'saved' && (
              <span style={{ fontSize: '11px', color: 'var(--g)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <span className="ms" style={{ fontSize: '13px' }}>check_circle</span> Auto-saved
              </span>
            )}
          </div>
          {orgScreen > 1 && (
            <button
              type="button"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                padding: '5px 12px',
                borderRadius: '8px',
                border: '1.5px solid var(--bdr, #cbd5e1)',
                background: 'var(--card-bg, #ffffff)',
                color: 'var(--ink, #0f172a)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
              onClick={() => saveOrgScreen(Math.max(1, orgScreen - 1) as 1 | 2 | 3 | 4)}
            >
              <span className="ms" style={{ fontSize: '15px' }}>arrow_back</span> Back
            </button>
          )}
        </div>

        {/* SCREEN 1: What does organisation do? */}
        {orgScreen === 1 && (
          <div>
            <h1 className="wt" id="wh" tabIndex={-1}>What does {orgName} do?</h1>
            <p className="wd" style={{ margin: '4px 0 16px', color: 'var(--mut)', fontSize: '13px' }}>
              Used for Section 2.1 (Brief History & Background) of your technical report.
            </p>

            <div className="f" style={{ margin: '14px 0' }}>
              <label htmlFor="org-what" style={{ fontWeight: 600, fontSize: '14px' }}>
                Core activities or domain <em aria-hidden="true" style={{ color: 'var(--e)' }}>*</em>
              </label>
              <textarea
                id="org-what"
                rows={4}
                value={orgWhat}
                onChange={(e) => setOrgWhat(e.target.value)}
                placeholder="e.g. A technology solutions company specializing in web application development, cloud infrastructure, and IT consultancy services for businesses and public institutions."
                style={{ width: '100%', padding: '12px', fontSize: '14px', borderRadius: '10px' }}
              />
              <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--mut)' }}>
                Grey hint is an example — your answer should reflect where you trained.
              </p>
            </div>

            {/* I'm not sure path */}
            <div style={{ marginTop: '16px', padding: '14px 16px', borderRadius: '10px', background: 'var(--bg, #f8fafc)', border: '1.5px solid var(--bdr, #cbd5e1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink, #0f172a)' }}>Not sure about their background?</span>
                <button
                  type="button"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: orgNotSure ? '1.5px solid #059669' : '1.5px solid #64748b',
                    background: orgNotSure ? '#059669' : '#ffffff',
                    color: orgNotSure ? '#ffffff' : '#0f172a',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease',
                  }}
                  onClick={() => {
                    const nextVal = !orgNotSure;
                    setOrgNotSure(nextVal);
                    if (nextVal && !orgWhat.trim()) {
                      setOrgWhat(`${orgName} is an established technical organisation located in ${details.addr || 'Nigeria'}.`);
                    }
                  }}
                >
                  <span className="ms" style={{ fontSize: '14px' }}>
                    {orgNotSure ? 'check' : 'help_outline'}
                  </span>
                  {orgNotSure ? 'Using standard details ✓' : "I'm not sure"}
                </button>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--mut)' }}>
                If you're not sure, Log2Def will synthesize verified details from your placement location and let you polish it later.
              </p>
            </div>
          </div>
        )}

        {/* SCREEN 2: When started and where based */}
        {orgScreen === 2 && (
          <div>
            <h1 className="wt" id="wh" tabIndex={-1}>When did it start and where is it based?</h1>
            <p className="wd" style={{ margin: '4px 0 16px', color: 'var(--mut)', fontSize: '13px' }}>
              Gives historical and geographic context to your SIWES attachment.
            </p>

            <div className="f" style={{ margin: '14px 0' }}>
              <label htmlFor="org-when" style={{ fontWeight: 600, fontSize: '14px' }}>
                Year founded or began operations <span className="mut" style={{ fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id="org-when"
                type="text"
                value={orgWhen}
                onChange={(e) => setOrgWhen(e.target.value)}
                placeholder="e.g. Founded in 2018"
                style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '10px' }}
              />
            </div>

            <div className="f" style={{ margin: '14px 0' }}>
              <label htmlFor="org-where" style={{ fontWeight: 600, fontSize: '14px' }}>
                Location / headquarters
              </label>
              <input
                id="org-where"
                type="text"
                value={orgWhere || details.addr || ''}
                onChange={(e) => setOrgWhere(e.target.value)}
                placeholder="e.g. Ikeja, Lagos State"
                style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '10px' }}
              />
              <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--g)' }}>
                Pre-filled from your company address.
              </p>
            </div>
          </div>
        )}

        {/* SCREEN 3: What does it aim to achieve (Mission & Objectives) */}
        {orgScreen === 3 && (
          <div>
            <h1 className="wt" id="wh" tabIndex={-1}>What does {orgName} aim to achieve?</h1>
            <p className="wd" style={{ margin: '4px 0 16px', color: 'var(--mut)', fontSize: '13px' }}>
              Used for Section 2.2 (Objectives of the Organisation).
            </p>

            {/* Toggle between writing and pasting */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <button
                type="button"
                className={`btn ${!orgPasteMode ? '' : 'o'}`}
                style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                onClick={() => setOrgPasteMode(false)}
              >
                Summarize objectives
              </button>
              <button
                type="button"
                className={`btn ${orgPasteMode ? '' : 'o'}`}
                style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                onClick={() => setOrgPasteMode(true)}
              >
                <span className="ms" style={{ fontSize: '16px' }}>content_paste</span> Paste from website
              </button>
            </div>

            {orgPasteMode ? (
              <div className="f" style={{ margin: '14px 0' }}>
                <label htmlFor="org-paste" style={{ fontWeight: 600, fontSize: '14px' }}>
                  Paste text from their website or company profile
                </label>
                <textarea
                  id="org-paste"
                  rows={5}
                  value={orgPasteText}
                  onChange={(e) => setOrgPasteText(e.target.value)}
                  placeholder="Paste their 'About Us', 'Mission', or 'Objectives' paragraph here..."
                  style={{ width: '100%', padding: '12px', fontSize: '14px', borderRadius: '10px' }}
                />
                <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--mut)' }}>
                  The writer will use this pasted text as its sole authoritative source for this section.
                </p>
              </div>
            ) : (
              <div className="f" style={{ margin: '14px 0' }}>
                <label htmlFor="org-objectives" style={{ fontWeight: 600, fontSize: '14px' }}>
                  Mission or main objectives <em aria-hidden="true" style={{ color: 'var(--e)' }}>*</em>
                </label>
                <textarea
                  id="org-objectives"
                  rows={4}
                  value={orgObjectives}
                  onChange={(e) => setOrgObjectives(e.target.value)}
                  placeholder="e.g. To deliver secure, high-availability software solutions and cultivate technological talent across West Africa."
                  style={{ width: '100%', padding: '12px', fontSize: '14px', borderRadius: '10px' }}
                />
              </div>
            )}

            {/* I'm not sure path */}
            <div style={{ marginTop: '16px', padding: '14px 16px', borderRadius: '10px', background: 'var(--bg, #f8fafc)', border: '1.5px solid var(--bdr, #cbd5e1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink, #0f172a)' }}>Don't have their formal mission statement?</span>
                <button
                  type="button"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid #059669',
                    background: '#ecfdf5',
                    color: '#065f46',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease',
                  }}
                  onClick={() => {
                    setOrgObjectives(`To deliver professional services, engineering quality, and innovative technical solutions in its operational domain.`);
                    showToast('Standard institutional objectives added.');
                  }}
                >
                  <span className="ms" style={{ fontSize: '14px' }}>add_task</span>
                  Use general objective
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: Leadership, Units, and Auto-built Organogram */}
        {orgScreen === 4 && (
          <div>
            <h1 className="wt" id="wh" tabIndex={-1}>Organisation Structure & Organogram</h1>
            <p className="wd" style={{ margin: '4px 0 16px', color: 'var(--mut)', fontSize: '13px' }}>
              Auto-builds Section 2.3 (Structure) and Section 2.4 (Organogram) from your entered boxes.
            </p>

            <div className="f" style={{ margin: '12px 0' }}>
              <label htmlFor="org-head" style={{ fontWeight: 600, fontSize: '13px' }}>
                Who heads {orgName}? (Job title) <em aria-hidden="true" style={{ color: 'var(--e)' }}>*</em>
              </label>
              <input
                id="org-head"
                type="text"
                value={headTitle}
                onChange={(e) => setHeadTitle(e.target.value)}
                placeholder="e.g. Managing Director / Chief Executive Officer"
                style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px' }}
              />
            </div>

            <div className="f" style={{ margin: '12px 0' }}>
              <label style={{ fontWeight: 600, fontSize: '13px', display: 'block', marginBottom: '6px' }}>
                Departments or Operating Units (add as chips)
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                {orgUnits.map((unit, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 12px',
                      borderRadius: '16px',
                      fontSize: '13px',
                      background: studentUnit === unit ? 'rgba(16, 185, 129, 0.15)' : 'var(--card-bg, #ffffff)',
                      border: studentUnit === unit ? '1.5px solid var(--g)' : '1px solid var(--bdr)',
                      fontWeight: studentUnit === unit ? 700 : 500,
                      color: 'var(--ink, #0f172a)',
                    }}
                  >
                    <span>{unit}</span>
                    <button
                      type="button"
                      style={{ padding: '0 4px', color: 'var(--mut)', fontSize: '14px', lineHeight: 1, border: 'none', background: 'none', cursor: 'pointer' }}
                      onClick={() => setOrgUnits(orgUnits.filter((_, i) => i !== idx))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={newUnitInput}
                  onChange={(e) => setNewUnitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newUnitInput.trim()) {
                      e.preventDefault();
                      setOrgUnits([...orgUnits, newUnitInput.trim()]);
                      setNewUnitInput('');
                    }
                  }}
                  placeholder="Add another unit/department and press enter"
                  style={{ flex: 1, padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
                />
                <button
                  type="button"
                  className="btn o"
                  style={{ padding: '8px 14px', fontSize: '13px' }}
                  onClick={() => {
                    if (newUnitInput.trim()) {
                      setOrgUnits([...orgUnits, newUnitInput.trim()]);
                      setNewUnitInput('');
                    }
                  }}
                >
                  + Add
                </button>
              </div>
            </div>

            <div className="f" style={{ margin: '12px 0' }}>
              <label style={{ fontWeight: 600, fontSize: '13px', display: 'block', marginBottom: '6px' }}>
                Which unit did you work in? <em aria-hidden="true" style={{ color: 'var(--e)' }}>*</em>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {orgUnits.map((u) => (
                  <button
                    key={u}
                    type="button"
                    className={`btn ${studentUnit === u ? '' : 'o'}`}
                    style={{
                      padding: '6px 14px',
                      fontSize: '13px',
                      fontWeight: studentUnit === u ? 700 : 500,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    }}
                    onClick={() => {
                      setStudentUnit(u);
                      saveStep4Data({ student_unit: u });
                    }}
                  >
                    {studentUnit === u && <span className="ms" style={{ fontSize: '14px' }}>check</span>}
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="f" style={{ margin: '12px 0' }}>
              <label htmlFor="supervisor-title" style={{ fontWeight: 600, fontSize: '13px' }}>
                Who supervised you? (Job title) <span className="mut" style={{ fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id="supervisor-title"
                type="text"
                value={supervisorTitle}
                onChange={(e) => setSupervisorTitle(e.target.value)}
                placeholder="e.g. Senior Software Engineer / Technical Lead"
                style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px' }}
              />
            </div>

            {/* LIVE ORGANOGRAM PREVIEW */}
            <div style={{ marginTop: '18px', padding: '14px', borderRadius: '12px', background: 'var(--bg)', border: '1px solid var(--bdr)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="ms" style={{ fontSize: '18px', color: 'var(--g)' }}>account_tree</span>
                  Organogram Preview (Never adds unentered boxes)
                </span>
                <button
                  type="button"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '5px 12px',
                    borderRadius: '8px',
                    border: '1.5px solid #64748b',
                    background: '#ffffff',
                    color: '#0f172a',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease',
                  }}
                  onClick={() => {
                    setIsEditingTree(!isEditingTree);
                    if (!customTreeText) {
                      setCustomTreeText(computeOrganogramTree(headTitle, orgUnits, studentUnit, supervisorTitle));
                    }
                  }}
                >
                  <span className="ms" style={{ fontSize: '14px', color: '#059669' }}>
                    {isEditingTree ? 'account_tree' : 'edit'}
                  </span>
                  {isEditingTree ? 'Use auto-build' : 'Edit as text'}
                </button>
              </div>

              {isEditingTree ? (
                <textarea
                  rows={6}
                  value={customTreeText}
                  onChange={(e) => setCustomTreeText(e.target.value)}
                  style={{ width: '100%', fontFamily: 'monospace', fontSize: '13px', padding: '10px', borderRadius: '8px' }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px 4px' }}>
                  {treeToShow.split('\n').map((line, idx) => {
                    if (!line.trim()) return null;
                    const indent = line.length - line.trimStart().length;
                    const isStudent = line.includes('SIWES Intern');
                    return (
                      <div
                        key={idx}
                        style={{
                          marginLeft: `${indent * 12}px`,
                          padding: '6px 12px',
                          borderRadius: '8px',
                          background: isStudent ? 'rgba(16, 185, 129, 0.15)' : indent === 0 ? 'rgba(30, 41, 59, 0.06)' : 'var(--card-bg, #fff)',
                          border: isStudent ? '1px solid var(--g)' : '1px solid var(--bdr)',
                          fontSize: '13px',
                          fontWeight: isStudent || indent === 0 ? 700 : 500,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          width: 'fit-content',
                        }}
                      >
                        <span className="ms" style={{ fontSize: '14px', color: isStudent ? 'var(--g)' : 'var(--mut)' }}>
                          {indent === 0 ? 'domain' : isStudent ? 'school' : 'person'}
                        </span>
                        {line.trim()}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  
}
