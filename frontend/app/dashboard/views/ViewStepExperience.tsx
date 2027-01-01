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
export default function ViewStepExperience({ ctx }: { ctx: DashboardCtx }) {
  const { autoSaveStatus, challenge2Text, challengeText, challengesNone, customRecommendation, details, entries, experienceAdditional, experienceDuties, experienceTools, newToolInput, selectedRecommendations, setChallenge2Text, setChallengeText, setChallengesNone, setCustomRecommendation, setExperienceAdditional, setExperienceDuties, setExperienceTools, setNewToolInput, setSelectedRecommendations, setShowSecondPair, setSolution2Text, setSolutionText, showSecondPair, solution2Text, solutionText } = ctx;
  
    // Collect logbook duties from verified entries
    const logbookDuties = entries
      .map((e) => (e.t || e.activity_summary || '').trim())
      .filter((text): text is string => Boolean(text));
    const displayDuties = experienceDuties || (logbookDuties.length > 0 ? logbookDuties.slice(0, 5).join('\n') : '');

    return (
      <div className="view" id="step-5-experience">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <h1 className="wt" id="wh" tabIndex={-1} style={{ margin: 0 }}>Your experience</h1>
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
        <p className="wd" style={{ margin: '4px 0 16px', color: 'var(--mut)', fontSize: '13px' }}>
          Confirms your technical duties, tools, and reflections for Chapters 3 and 4.
        </p>

        {/* 1. Day-to-day Responsibilities */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <label htmlFor="exp-duties" style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="ms" style={{ color: 'var(--g)', fontSize: '18px' }}>assignment</span>
              What were you responsible for day-to-day?
            </label>
            <span style={{ fontSize: '11px', color: '#059669', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '8px' }}>
              from your logbook · tap to confirm
            </span>
          </div>
          <textarea
            id="exp-duties"
            rows={4}
            value={displayDuties}
            onChange={(e) => setExperienceDuties(e.target.value)}
            placeholder="e.g. Diagnosed hardware and network interface issues.\nInstalled operating systems and configured office workstations.\nAssisted software team with code testing and documentation."
            style={{ width: '100%', padding: '10px 12px', fontSize: '13px', borderRadius: '8px', lineHeight: 1.5 }}
          />

          <div style={{ marginTop: '10px' }}>
            <label htmlFor="exp-add" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mut)' }}>
              Anything to add? (Optional)
            </label>
            <input
              id="exp-add"
              type="text"
              value={experienceAdditional}
              onChange={(e) => setExperienceAdditional(e.target.value)}
              placeholder="e.g. Attended weekly technical design reviews with senior engineers"
              style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px', marginTop: '4px' }}
            />
          </div>
        </div>

        {/* 2. Tools or Equipment Used */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <label style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="ms" style={{ color: 'var(--g)', fontSize: '18px' }}>build</span>
              What tools or equipment did you use?
            </label>
            <span style={{ fontSize: '11px', color: 'var(--mut)' }}>
              tap off or add to
            </span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '12px', color: 'var(--mut)' }}>
            Populated from your logbook entries. Only tools you keep here will be included.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            {experienceTools.map((tool, idx) => (
              <span
                key={idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  fontSize: '13px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid var(--g)',
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                <span>{tool}</span>
                <button
                  type="button"
                  className="tx"
                  style={{ padding: 0, color: 'var(--mut)', fontSize: '14px', lineHeight: 1 }}
                  onClick={() => setExperienceTools(experienceTools.filter((_, i) => i !== idx))}
                  aria-label={`Remove ${tool}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={newToolInput}
              onChange={(e) => setNewToolInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newToolInput.trim()) {
                  e.preventDefault();
                  if (!experienceTools.includes(newToolInput.trim())) {
                    setExperienceTools([...experienceTools, newToolInput.trim()]);
                  }
                  setNewToolInput('');
                }
              }}
              placeholder="e.g. Multimeter, Microsoft Excel, Microscope"
              style={{ flex: 1, padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
            />
            <button
              type="button"
              className="btn o"
              style={{ padding: '8px 14px', fontSize: '13px' }}
              onClick={() => {
                if (newToolInput.trim() && !experienceTools.includes(newToolInput.trim())) {
                  setExperienceTools([...experienceTools, newToolInput.trim()]);
                  setNewToolInput('');
                }
              }}
            >
              + Add tool
            </button>
          </div>
        </div>

        {/* 3. Challenges Faced */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <label style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="ms" style={{ color: 'var(--g)', fontSize: '18px' }}>psychology</span>
              Any challenges you faced? <span className="mut" style={{ fontWeight: 400 }}>(optional)</span>
            </label>
            <button
              type="button"
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: '8px',
                border: challengesNone ? '1.5px solid #059669' : '1.5px solid #64748b',
                background: challengesNone ? '#059669' : '#ffffff',
                color: challengesNone ? '#ffffff' : '#0f172a',
                boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.15s ease',
              }}
              onClick={() => {
                const nextNone = !challengesNone;
                setChallengesNone(nextNone);
                if (nextNone) {
                  setChallengeText('');
                  setSolutionText('');
                  setChallenge2Text('');
                  setSolution2Text('');
                  setShowSecondPair(false);
                }
              }}
            >
              <span className="ms" style={{ fontSize: '14px' }}>
                {challengesNone ? 'check' : 'add'}
              </span>
              {challengesNone ? '✓ Nothing major' : 'Nothing major'}
            </button>
          </div>

          {!challengesNone ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--mut)' }}>Challenge 1</span>
                <input
                  type="text"
                  value={challengeText}
                  onChange={(e) => setChallengeText(e.target.value)}
                  placeholder="What real challenge did you encounter? (e.g. Intermittent network connectivity during deployment)"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
                />
                <input
                  type="text"
                  value={solutionText}
                  onChange={(e) => setSolutionText(e.target.value)}
                  placeholder="How did you resolve it? (e.g. Re-terminated Ethernet RJ-45 connectors and rerouted trunk lines)"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
                />
              </div>

              {!showSecondPair ? (
                <button
                  type="button"
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--bdr, #cbd5e1)',
                    background: 'var(--card-bg, #ffffff)',
                    color: 'var(--ink, #0f172a)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    alignSelf: 'flex-start',
                    marginTop: '4px',
                  }}
                  onClick={() => setShowSecondPair(true)}
                >
                  <span className="ms" style={{ fontSize: '15px', color: 'var(--g)' }}>add</span>
                  Add another challenge & solution (optional)
                </button>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 12px', background: 'var(--bg, #f8fafc)', borderRadius: '8px', border: '1px solid var(--bdr, #cbd5e1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--mut)' }}>Challenge 2 (optional)</span>
                    <button
                      type="button"
                      style={{ fontSize: '11px', color: 'var(--mut)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                      onClick={() => {
                        setShowSecondPair(false);
                        setChallenge2Text('');
                        setSolution2Text('');
                      }}
                    >
                      Remove ×
                    </button>
                  </div>
                  <input
                    type="text"
                    value={challenge2Text}
                    onChange={(e) => setChallenge2Text(e.target.value)}
                    placeholder="Second challenge encountered..."
                    style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
                  />
                  <input
                    type="text"
                    value={solution2Text}
                    onChange={(e) => setSolution2Text(e.target.value)}
                    placeholder="How was this second challenge resolved?..."
                    style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
                  />
                </div>
              )}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--mut)' }}>
              Selected: Nothing major. Log2Def will state that duties were completed without significant impediment.
            </p>
          )}
        </div>

        {/* 4. Recommendations */}
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <label style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <span className="ms" style={{ color: 'var(--g)', fontSize: '18px' }}>recommend</span>
            Recommendations for {details.co || 'organisation'} or SIWES? <span className="mut" style={{ fontWeight: 400 }}>(optional)</span>
          </label>
          <p style={{ margin: '0 0 10px', fontSize: '12px', color: 'var(--mut)' }}>
            Tap suggestions to include, or type your own. Suggestions start unselected.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
            {RECOMMENDATION_SUGGESTIONS.map((sug, idx) => {
              const isSelected = selectedRecommendations.includes(sug);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      setSelectedRecommendations(selectedRecommendations.filter((item) => item !== sug));
                    } else {
                      setSelectedRecommendations([...selectedRecommendations, sug]);
                    }
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    border: isSelected ? '1px solid var(--g)' : '1px solid var(--bdr)',
                    background: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--ink)',
                  }}
                >
                  <span className="ms" style={{ fontSize: '16px', color: isSelected ? 'var(--g)' : 'var(--mut)' }}>
                    {isSelected ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <span>{sug}</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={customRecommendation}
            onChange={(e) => setCustomRecommendation(e.target.value)}
            placeholder="+ Add your own custom recommendation"
            style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '8px' }}
          />
        </div>
      </div>
    );
  
}
