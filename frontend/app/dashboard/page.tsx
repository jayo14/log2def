'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import '@/app/dashboard.css';
import { SN, GS, SEC, RECOMMENDATION_SUGGESTIONS, FLD, COLLEGES, INSTITUTIONS, CAMPUS_LOCATIONS, LogPage, LogEntry, ReportImage, formatBytes } from './constants';
import { useDashboardController } from './controller';
import ViewHomeView from './views/ViewHomeView';
import ViewPrimaryCta from './views/ViewPrimaryCta';

// Screens that are not visible on first paint load on demand.
const ViewStep1 = dynamic(() => import('./views/ViewStep1'), { loading: () => null });
const ViewStep2 = dynamic(() => import('./views/ViewStep2'), { loading: () => null });
const ViewStep3 = dynamic(() => import('./views/ViewStep3'), { loading: () => null });
const ViewStepOrganisation = dynamic(() => import('./views/ViewStepOrganisation'), { loading: () => null });
const ViewStepExperience = dynamic(() => import('./views/ViewStepExperience'), { loading: () => null });
const ViewStepExtras = dynamic(() => import('./views/ViewStepExtras'), { loading: () => null });
const ViewStepReadySummary = dynamic(() => import('./views/ViewStepReadySummary'), { loading: () => null });
const ViewLogbooksView = dynamic(() => import('./views/ViewLogbooksView'), { loading: () => null });
const ViewReportsView = dynamic(() => import('./views/ViewReportsView'), { loading: () => null });
const ViewSettingsView = dynamic(() => import('./views/ViewSettingsView'), { loading: () => null });
const ViewSheetContent = dynamic(() => import('./views/ViewSheetContent'), { loading: () => null });
const ViewCreateReportModal = dynamic(() => import('./views/ViewCreateReportModal'), { loading: () => null });
const ViewDeleteProjectModal = dynamic(() => import('./views/ViewDeleteProjectModal'), { loading: () => null });

export default function DashboardPage() {
  const ctx = useDashboardController();
  const { activeProject, activeSheet, autoSaveStatus, cameraFlash, checkoutModal, closeCamera, closeSheet, currentTab, deliveryData, details, deviceOS, downloadLoading, executeRealFileDownload, genState, handleScroll, inFlow, initiateDeliverySquadPayment, initiateDigitalSquadPayment, installDismissed, isCameraActive, isCreateReportModalOpen, isHydrated, isPro, isScrolled, pages, paymentMethod, paymentSuccess, projectToDelete, reading, saveStep2Data, saveStep4Data, saveStep5Data, saveStep6Data, scrRef, setCheckoutModal, setCurrentTab, setDeliveryData, setInFlow, setInstallDismissed, setPaymentMethod, setPaymentSuccess, setShowInstallModal, setStep, showInstallModal, showToast, snapPhoto, squadCheckoutLoading, step, switchCamera, switchTab, toastMessage, userFullName, videoRef } = ctx;


  if (!isHydrated) {
    return (
      <div className="dashboard-root" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <span className="ms" style={{ fontSize: '32px', color: 'var(--g)', animation: 'spin 1.2s linear infinite' }}>
            sync
          </span>
          <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--mut)', fontWeight: 600 }}>Loading Log2Def…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-root" suppressHydrationWarning>
      <div className={`app ${inFlow ? 'wz nt' : ''} ${isScrolled ? 'sc' : ''}`} id="app">
        {/* Main Viewport Container */}
        <div className="scr" id="scr" ref={scrRef} onScroll={handleScroll} tabIndex={-1}>
          {inFlow ? (
            <>
              {/* Wizard Sticky Top Header */}
              <div className="wh">
                <div className="row sb">
                  <button
                    className="ib"
                    type="button"
                    onClick={async () => {
                      if (step === 2) await saveStep2Data();
                      if (step === 4) await saveStep4Data();
                      if (step === 5) await saveStep5Data();
                      if (step === 6) await saveStep6Data();
                      setInFlow(false);
                      setCurrentTab('home');
                      showToast('Progress saved');
                    }}
                    aria-label="Save and close"
                  >
                    <span className="ms" aria-hidden="true">
                      close
                    </span>
                  </button>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <b style={{ fontSize: '14px' }}>
                        Step {step} of 7 · {SN[step - 1]}
                      </b>
                      {autoSaveStatus === 'saving' && (
                        <span style={{ fontSize: '11px', color: 'var(--mut)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <span className="ms" style={{ fontSize: '12px', animation: 'spin 1s linear infinite' }}>sync</span> Saving...
                        </span>
                      )}
                      {autoSaveStatus === 'saved' && (
                        <span style={{ fontSize: '11px', color: 'var(--g)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <span className="ms" style={{ fontSize: '13px' }}>check_circle</span> Saved
                        </span>
                      )}
                    </div>
                    {activeProject?.title && (
                      <span style={{ fontSize: '11px', color: 'var(--mut)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                        {activeProject.title}
                      </span>
                    )}
                  </div>
                  <span className="sp" />
                </div>
                <div
                  className="wp"
                  role="progressbar"
                  aria-valuemin={1}
                  aria-valuemax={7}
                  aria-valuenow={step}
                  aria-label="Report progress"
                >
                  {SN.map((_, k) => (
                    <i key={k} className={k < step ? 'on' : ''} />
                  ))}
                </div>
              </div>

              {/* Wizard Steps (1 through 5) */}
              {step === 1 && <ViewStep1 ctx={ctx} />}
              {step === 2 && <ViewStep2 ctx={ctx} />}
              {step === 3 && <ViewStep3 ctx={ctx} />}
              {step === 4 && <ViewStepOrganisation ctx={ctx} />}
              {step === 5 && <ViewStepExperience ctx={ctx} />}
              {step === 6 && <ViewStepExtras ctx={ctx} />}
              {step === 7 && <ViewStepReadySummary ctx={ctx} />}
            </>
          ) : (
            <>
              {currentTab === 'home' && <ViewHomeView ctx={ctx} />}
              {currentTab === 'logbooks' && <ViewLogbooksView ctx={ctx} />}
              {currentTab === 'reports' && <ViewReportsView ctx={ctx} />}
              {currentTab === 'settings' && <ViewSettingsView ctx={ctx} />}
            </>
          )}
        </div>

        {/* Tab Bar (Visible when outside wizard) */}
        <nav className="tb" id="tb" aria-label="Main">
          <button
            type="button"
            onClick={() => switchTab('home')}
            data-t="home"
            aria-current={currentTab === 'home' && !inFlow ? 'page' : undefined}
          >
            <span className="ms" aria-hidden="true">
              home
            </span>
            Home
          </button>
          <button
            type="button"
            onClick={() => switchTab('logbooks')}
            data-t="logbooks"
            aria-current={currentTab === 'logbooks' && !inFlow ? 'page' : undefined}
          >
            <span className="ms" aria-hidden="true">
              menu_book
            </span>
            Logbooks
          </button>
          <button
            type="button"
            onClick={() => switchTab('reports')}
            data-t="reports"
            aria-current={currentTab === 'reports' && !inFlow ? 'page' : undefined}
          >
            <span className="ms" aria-hidden="true">
              description
            </span>
            Reports
          </button>
          <button
            type="button"
            onClick={() => switchTab('settings')}
            data-t="settings"
            aria-current={currentTab === 'settings' && !inFlow ? 'page' : undefined}
          >
            <span className="ms" aria-hidden="true">
              settings
            </span>
            Settings
          </button>
        </nav>

        {/* Wizard Bottom Action Bar (#nv) */}
        {inFlow && (
          <div id="nv">
            <div className="wc">
              <button
                className="btn o"
                type="button"
                style={{ flex: '0 0 42%' }}
                disabled={step === 1 || reading || (step === 7 && genState === 1)}
                onClick={async () => {
                  if (step === 2) await saveStep2Data();
                  if (step === 4) await saveStep4Data();
                  if (step === 5) await saveStep5Data();
                  if (step === 6) await saveStep6Data();
                  setStep((prev) => Math.max(1, prev - 1));
                  if (scrRef.current) scrRef.current.scrollTop = 0;
                }}
              >
                <span className="ms" aria-hidden="true">
                  arrow_back
                </span>
                Previous
              </button>
              {<ViewPrimaryCta ctx={ctx} />}
            </div>
          </div>
        )}

        {/* In-app Camera Overlay (#cv) */}
        {isCameraActive && (
          <div id="cv" className={cameraFlash ? 'fl' : ''}>
            <video ref={videoRef} id="vd" playsInline autoPlay muted aria-label="Camera" />
            <div className="cf" aria-hidden="true" />
            <div className="ct">
              <button
                className="ib"
                type="button"
                onClick={closeCamera}
                aria-label="Close camera"
              >
                <span className="ms" aria-hidden="true">
                  close
                </span>
              </button>
              <span className="chip" id="cc" role="status">
                {pages.length} page{pages.length === 1 ? '' : 's'}
              </span>
              <button
                className="ib"
                type="button"
                onClick={switchCamera}
                aria-label="Switch camera"
              >
                <span className="ms" aria-hidden="true">
                  cameraswitch
                </span>
              </button>
            </div>
            <p className="ctip">Fit the whole page</p>
            <div className="cb">
              <div className="cth" id="cth">
                {pages.length > 0 && pages[pages.length - 1].th ? (
                  <img src={pages[pages.length - 1].th} alt="Last page" />
                ) : null}
              </div>
              <button
                className="sh2"
                type="button"
                onClick={snapPhoto}
                aria-label="Take photo"
              />
              <button className="btn s" type="button" onClick={closeCamera}>
                Done
              </button>
            </div>
          </div>
        )}

        {/* Details & Entries Editing Sheet (#layer) */}
        {activeSheet && (
          <div id="layer">
            <div className="bd" onClick={closeSheet} />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Dialog"
              tabIndex={-1}
            >
              <div className="hd" />
              {<ViewSheetContent ctx={ctx} />}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CHECKOUT MODAL 1: DIGITAL REPORT (NGN 2,000)             */}
        {/* ======================================================== */}
        {checkoutModal === 'digital' && (
          <div id="checkout-digital">
            <div className="bd" onClick={() => !squadCheckoutLoading && setCheckoutModal(null)} />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Digital Checkout"
              tabIndex={-1}
            >
              <div className="hd" />
              <h2>Checkout · Digital Report</h2>
              <p className="mut" style={{ fontSize: '13.5px', marginBottom: '14px' }}>
                Instant access to download your institutional technical report.
              </p>

              <div className="checkout-card">
                <div className="row sb">
                  <div>
                    <b>SIWES Technical Report</b>
                    <small className="mut" style={{ display: 'block', marginTop: '2px' }}>
                      PDF (Print Ready) + Word DOCX (Editable)
                    </small>
                  </div>
                  <span className="chip">Digital</span>
                </div>

                <div className="checkout-price">
                  <span>Total Amount</span>
                  <b>NGN 2,000</b>
                </div>

                <div style={{ fontSize: '13px', color: 'var(--mut)', marginBottom: '16px' }}>
                  Student: <b>{details.name || userFullName || 'Student'}</b> ({details.matric || 'Matric not set'})
                </div>

                <p style={{ fontWeight: 800, fontSize: '13px', marginBottom: '8px' }}>
                  SELECT PAYMENT METHOD
                </p>

                <div
                  className={`pay-option ${paymentMethod === 'card' ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  <span className="ms" style={{ color: 'var(--g)' }}>
                    credit_card
                  </span>
                  <div style={{ flex: 1 }}>
                    <div>Debit / Credit Card</div>
                    <small className="mut">Mastercard, Visa, Verve</small>
                  </div>
                  {paymentMethod === 'card' && (
                    <span className="ms" style={{ color: 'var(--g)' }}>
                      check_circle
                    </span>
                  )}
                </div>

                <div
                  className={`pay-option ${paymentMethod === 'transfer' ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod('transfer')}
                >
                  <span className="ms" style={{ color: 'var(--g)' }}>
                    account_balance
                  </span>
                  <div style={{ flex: 1 }}>
                    <div>Bank Transfer</div>
                    <small className="mut">Instant automated verification</small>
                  </div>
                  {paymentMethod === 'transfer' && (
                    <span className="ms" style={{ color: 'var(--g)' }}>
                      check_circle
                    </span>
                  )}
                </div>

                <button
                  className="btn w"
                  type="button"
                  disabled={squadCheckoutLoading}
                  onClick={initiateDigitalSquadPayment}
                  style={{ marginTop: '14px' }}
                >
                  {squadCheckoutLoading ? (
                    <>
                      <span className="ms" style={{ animation: 'spin 1s linear infinite' }}>
                        sync
                      </span>
                      Starting Payment…
                    </>
                  ) : (
                    <>
                      <span className="ms">lock</span>
                      Pay NGN 2,000 Now
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CHECKOUT MODAL 2: PRINT & SPIRAL BINDING DELIVERY (NGN 4,000) */}
        {/* ======================================================== */}
        {checkoutModal === 'delivery' && !isPro && (
          <div id="checkout-delivery">
            <div className="bd" onClick={() => !squadCheckoutLoading && setCheckoutModal(null)} />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Delivery Checkout"
              tabIndex={-1}
            >
              <div className="hd" />
              <h2>Print & Spiral Binding Delivery</h2>
              <p className="mut" style={{ fontSize: '13.5px', marginBottom: '14px' }}>
                Your report printed, spiral-bound, and delivered directly to your campus or address.
              </p>

              <div className="checkout-card">
                <div className="checkout-price" style={{ margin: '0 0 16px' }}>
                  <span>Print, Binding & Delivery</span>
                  <b>NGN 4,000</b>
                </div>

                {/* Delivery Form */}
                <div className="f" style={{ marginBottom: '12px' }}>
                  <label htmlFor="del_name">
                    Recipient Full Name <em aria-hidden="true">*</em>
                  </label>
                  <input
                    id="del_name"
                    type="text"
                    value={deliveryData.recipientName}
                    onChange={(e) =>
                      setDeliveryData((prev) => ({ ...prev, recipientName: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="f" style={{ marginBottom: '12px' }}>
                  <label htmlFor="del_phone">
                    Phone Number / WhatsApp for Rider <em aria-hidden="true">*</em>
                  </label>
                  <input
                    id="del_phone"
                    type="tel"
                    placeholder="e.g. 08012345678"
                    value={deliveryData.phone}
                    onChange={(e) =>
                      setDeliveryData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="f" style={{ marginBottom: '12px' }}>
                  <label htmlFor="del_location">
                    Delivery Location
                  </label>
                  <input
                    id="del_location"
                    type="text"
                    placeholder="e.g. Hostel Name, Department, Street, City"
                    value={deliveryData.campusLocation}
                    onChange={(e) =>
                      setDeliveryData((prev) => ({ ...prev, campusLocation: e.target.value }))
                    }
                  />
                </div>

                <div className="f" style={{ marginBottom: '16px' }}>
                  <label htmlFor="del_date">
                    Preferred Delivery Date <em aria-hidden="true">*</em>
                  </label>
                  <input
                    id="del_date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={deliveryData.deliveryDate}
                    onChange={(e) =>
                      setDeliveryData((prev) => ({ ...prev, deliveryDate: e.target.value }))
                    }
                    required
                  />
                </div>

                <button
                  className="btn w"
                  type="button"
                  disabled={squadCheckoutLoading}
                  onClick={initiateDeliverySquadPayment}
                >
                  {squadCheckoutLoading ? (
                    <>
                      <span className="ms" style={{ animation: 'spin 1s linear infinite' }}>
                        sync
                      </span>
                      Starting Payment…
                    </>
                  ) : (
                    <>
                      <span className="ms">check_circle</span>
                      Pay NGN 4,000 & Confirm Delivery
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* PAYMENT SUCCESS SCREEN: DIGITAL (DOWNLOAD UNLOCKED)      */}
        {/* ======================================================== */}
        {paymentSuccess?.type === 'digital' && (
          <div id="payment-success">
            <div className="bd" onClick={() => setPaymentSuccess(null)} />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Payment Successful"
              tabIndex={-1}
            >
              <div className="hd" />
              <div className="big" style={{ padding: '10px 0 8px' }}>
                <div className="ok">
                  <span className="ms" aria-hidden="true">
                    check
                  </span>
                </div>
                <h2>Payment Successful!</h2>
                <p style={{ marginTop: '6px' }}>
                  Payment of <b>NGN 2,000</b> confirmed.
                  <br />
                  Reference: <code>{paymentSuccess.txRef}</code>
                </p>
              </div>

              <div className="checkout-card" style={{ background: '#f8faf9', marginTop: '12px' }}>
                <p style={{ fontWeight: 800, fontSize: '13px', marginBottom: '12px' }}>
                  DOWNLOAD YOUR TECHNICAL REPORT NOW:
                </p>

                <button
                  className="btn w"
                  type="button"
                  disabled={downloadLoading}
                  onClick={() => executeRealFileDownload('PDF')}
                  style={{ marginBottom: '10px' }}
                >
                  <span className="ms" aria-hidden="true" style={downloadLoading ? { animation: 'spin 1s linear infinite' } : {}}>
                    picture_as_pdf
                  </span>
                  {downloadLoading ? 'Preparing PDF…' : 'Download PDF (Print Ready)'}
                </button>

                <button
                  className="btn o w"
                  type="button"
                  disabled={downloadLoading}
                  onClick={() => executeRealFileDownload('Word')}
                >
                  <span className="ms" aria-hidden="true" style={downloadLoading ? { animation: 'spin 1s linear infinite' } : {}}>
                    description
                  </span>
                  {downloadLoading ? 'Preparing Word…' : 'Download Word DOCX (Editable)'}
                </button>
              </div>

              <button
                className="btn o w s"
                type="button"
                onClick={() => setPaymentSuccess(null)}
                style={{ marginTop: '10px' }}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* PAYMENT SUCCESS SCREEN: PHYSICAL DELIVERY CONFIRMED      */}
        {/* ======================================================== */}
        {paymentSuccess?.type === 'delivery' && (
          <div id="delivery-success">
            <div className="bd" onClick={() => setPaymentSuccess(null)} />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Delivery Confirmed"
              tabIndex={-1}
            >
              <div className="hd" />
              <div className="big" style={{ padding: '10px 0 8px' }}>
                <div className="ok" style={{ background: '#dcf0e7', color: 'var(--g)' }}>
                  <span className="ms" aria-hidden="true">
                    local_shipping
                  </span>
                </div>
                <h2>Delivery Order Confirmed!</h2>
                <p style={{ marginTop: '6px' }}>
                  Payment of <b>NGN 4,000</b> confirmed.
                  <br />
                  Tracking Ref: <code>{paymentSuccess.txRef}</code>
                </p>
              </div>

              <div className="checkout-card" style={{ fontSize: '13.5px', marginTop: '10px' }}>
                <div className="row sb" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '8px' }}>
                  <span className="mut">Delivery Date:</span>
                  <b>{paymentSuccess.deliveryDetails?.date}</b>
                </div>

                <div className="row sb" style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
                  <span className="mut">Location:</span>
                  <b style={{ textAlign: 'right', maxWidth: '65%' }}>
                    {paymentSuccess.deliveryDetails?.location}
                    {paymentSuccess.deliveryDetails?.customAddress ? ` (${paymentSuccess.deliveryDetails.customAddress})` : ''}
                  </b>
                </div>

                <div className="row sb" style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
                  <span className="mut">Recipient:</span>
                  <b>{paymentSuccess.deliveryDetails?.recipient} ({paymentSuccess.deliveryDetails?.phone})</b>
                </div>

                <div className="row sb" style={{ paddingTop: '8px' }}>
                  <span className="mut">Status:</span>
                  <span className="chip">Laser Printing & Spiral Binding</span>
                </div>
              </div>

              {/* Direct WhatsApp Follow-up Button */}
              {(() => {
                const det = paymentSuccess.deliveryDetails;
                const waMessage = `Hello Log2Def, I just paid NGN 4,000 for the printed and spiral-bound SIWES technical report delivery.%0A%0AOrder Ref: ${paymentSuccess.txRef}%0AName: ${encodeURIComponent(det?.recipient || '')}%0AMatric: ${encodeURIComponent(details.matric || '')}%0ALocation: ${encodeURIComponent((det?.location || '') + (det?.customAddress ? ' - ' + det.customAddress : ''))}%0ADelivery Date: ${encodeURIComponent(det?.date || '')}%0APhone: ${encodeURIComponent(det?.phone || '')}`;
                const waUrl = `https://wa.me/2348096044860?text=${waMessage}`;

                return (
                  <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-wa"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        style={{ flex: 'none' }}
                      >
                        <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.044.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.159.57 4.184 1.564 5.938l-1.564 5.719 5.864-1.538c1.703.929 3.655 1.461 5.736 1.461 6.627 0 12-5.373 12-12s-5.373-12-12-12z" />
                      </svg>
                      Follow up on WhatsApp (+234 809 604 4860)
                    </a>

                    <button
                      className="btn o w s"
                      type="button"
                      onClick={() => setPaymentSuccess(null)}
                    >
                      Back to Dashboard
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* OS-AWARE INSTALL GUIDANCE MODAL / SHEET                  */}
        {/* ======================================================== */}
        {showInstallModal && !installDismissed && (
          <div id="install-modal">
            <div
              className="bd"
              onClick={() => {
                setShowInstallModal(false);
                setInstallDismissed(true);
                try {
                  localStorage.setItem('log2def_install_dismissed', 'true');
                } catch {}
              }}
            />
            <div
              className="sht"
              role="dialog"
              aria-modal="true"
              aria-label="Install Log2Def"
              tabIndex={-1}
            >
              <div className="hd" />
              <div style={{ textAlign: 'center', padding: '6px 0 16px' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '16px',
                    background: 'var(--mint)',
                    color: 'var(--g)',
                    display: 'grid',
                    placeItems: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <span className="ms" style={{ fontSize: '28px' }}>
                    {deviceOS === 'ios' ? 'phone_iphone' : deviceOS === 'android' ? 'android' : 'download'}
                  </span>
                </div>
                <h2 style={{ fontSize: '20px', margin: '0 0 6px' }}>
                  {deviceOS === 'ios'
                    ? 'Install on iPhone or iPad'
                    : deviceOS === 'android'
                    ? 'Install on Android'
                    : 'Install Log2Def App'}
                </h2>
                <p style={{ color: 'var(--mut)', fontSize: '13px' }}>
                  {deviceOS === 'ios'
                    ? 'Install Log2Def to your home screen for quick, full-screen access anytime.'
                    : deviceOS === 'android'
                    ? 'Add Log2Def to your home screen for an instant app experience.'
                    : 'Install Log2Def as a standalone desktop app on your computer.'}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                {deviceOS === 'ios' ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        1
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Tap the <b>Share</b> button{' '}
                        <span className="ms" style={{ fontSize: '16px', verticalAlign: 'middle', color: 'var(--g)' }}>
                          ios_share
                        </span>{' '}
                        at the bottom of Safari.
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        2
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Scroll down and select <b>Add to Home Screen</b>{' '}
                        <span className="ms" style={{ fontSize: '16px', verticalAlign: 'middle', color: 'var(--g)' }}>
                          add_box
                        </span>
                        .
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        3
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Tap <b>Add</b> in the top right corner. All done!
                      </div>
                    </div>
                  </>
                ) : deviceOS === 'android' ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        1
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Tap the <b>Menu (three dots ⋮)</b> at the top-right of Chrome.
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        2
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Select <b>Install app</b> or <b>Add to Home screen</b>.
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        background: 'var(--card)',
                        borderRadius: '14px',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'var(--g)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '12px',
                          flexShrink: 0,
                        }}
                      >
                        3
                      </span>
                      <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                        Tap <b>Install</b> to confirm and launch from your app drawer!
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      padding: '14px',
                      background: 'var(--card)',
                      borderRadius: '14px',
                      border: '1px solid var(--line)',
                      fontSize: '13px',
                      lineHeight: 1.5,
                    }}
                  >
                    Click the <b>Install</b> icon in your browser’s address bar (or browser menu &rarr; <b>Install Log2Def</b>) to install as a desktop app.
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn w"
                onClick={() => {
                  setShowInstallModal(false);
                  setInstallDismissed(true);
                  try {
                    localStorage.setItem('log2def_install_dismissed', 'true');
                  } catch {}
                }}
              >
                Got it
              </button>
            </div>
          </div>
        )}

        {/* Create Report Modal */}
        {isCreateReportModalOpen && <ViewCreateReportModal ctx={ctx} />}

        {/* Delete Report Confirmation Modal */}
        {projectToDelete && <ViewDeleteProjectModal ctx={ctx} />}

        {/* Global Toast (#toast) */}
        <div
          id="toast"
          role="status"
          aria-live="polite"
          className={toastMessage ? 'on' : ''}
        >
          {toastMessage}
        </div>
      </div>
    </div>
  );
}
