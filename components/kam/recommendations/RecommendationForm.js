"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import StepProgress from "./StepProgress";
import BasicInformationStep from "./BasicInformationStep";
import FinancialTermsStep from "./FinancialTermsStep";
import ContactPersonsStep from "./ContactPersonsStep";
import ShippingDetailsStep from "./ShippingDetailsStep";
import RecommendationDetailsStep from "./RecommendationDetailsStep";
import { DRAFT_KEY, INITIAL_FORM } from "./recommendationData";
import { createCustomerCode, createCustomerCodeFromServer } from "@/lib/workflow";
import { runDatabaseAction } from "@/lib/database";

function normalizeCustomerCode(identifier) {
  return identifier ? identifier.replace(/^MLX-/, "MLX") : "";
}

export default function RecommendationForm({ session, onCustomerCodeChange }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [currentStep, setCurrentStep] = useState(1);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadDraft() {
      // 1. Try to load draft from backend first (persists across logout)
      let draftForm = {};
      let nextStep = 1;

      try {
        const result = await runDatabaseAction("loadDraft");
        if (result.ok && result.draft) {
          draftForm = result.draft.form || {};
          nextStep = result.draft.currentStep || 1;
        }
      } catch {
        // Backend load failed, fall through to localStorage
      }

      // 2. If no backend draft, check localStorage (backward compatibility)
      if (!draftForm.identifier) {
        const userDraftKey = `${DRAFT_KEY}.${session?.id || "anonymous"}`;
        const localDraft = localStorage.getItem(userDraftKey) || localStorage.getItem(DRAFT_KEY);
        if (localDraft) {
          try {
            const parsed = JSON.parse(localDraft);
            draftForm = parsed.form || parsed;
            nextStep = parsed.currentStep || 1;
          } catch {
            // ignore parse errors
          }
        }
      }

      const identifier = normalizeCustomerCode(draftForm.identifier) || createCustomerCode();
      const nextForm = { ...INITIAL_FORM, ...draftForm, identifier };

      setForm(nextForm);
      setCurrentStep(nextStep);
      onCustomerCodeChange?.(identifier);
      setLoaded(true);

      // If no identifier from draft, generate from server
      if (!draftForm.identifier) {
        try {
          const serverIdentifier = await createCustomerCodeFromServer();
          const serverForm = { ...nextForm, identifier: serverIdentifier };
          setForm(serverForm);
          onCustomerCodeChange?.(serverIdentifier);
          await persistToServer(serverForm, nextStep);
        } catch {
          // fallback to local identifier
          await persistToServer(nextForm, nextStep);
        }
      }
    }
    loadDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onCustomerCodeChange, session]);

  async function persistToServer(formData = form, step = currentStep) {
    const userDraftKey = `${DRAFT_KEY}.${session?.id || "anonymous"}`;
    // Save to localStorage as immediate backup
    localStorage.setItem(userDraftKey, JSON.stringify({ form: formData, currentStep: step }));
    // Save to backend for persistence across sessions
    try {
      await runDatabaseAction("saveDraft", { form: formData, currentStep: step });
    } catch {
      // silently fail — localStorage backup is already saved
    }
  }

  function updateForm(event) {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => {
      const nextForm = { ...current, [event.target.name]: value };
      if (event.target.name === "useKeyAsFinancial") {
        if (value) {
          nextForm.financialName = current.keyName;
          nextForm.financialDesignation = current.keyDesignation;
          nextForm.financialMobile = current.keyMobile;
          nextForm.financialEmail = current.keyEmail;
        } else {
          nextForm.financialName = "";
          nextForm.financialDesignation = "";
          nextForm.financialMobile = "";
          nextForm.financialEmail = "";
        }
      }
      if (current.useKeyAsFinancial && event.target.name.startsWith("key")) {
        nextForm[`financial${event.target.name.slice(3)}`] = value;
      }
      return nextForm;
    });
  }

  function persist(step = currentStep) {
    persistToServer(form, step);
  }

  function saveDraft() {
    persistToServer(form, currentStep);
    Swal.fire({ icon: "success", title: "Draft saved", timer: 900, showConfirmButton: false });
  }

  function nextStep(event) {
    event.preventDefault();
    if (!event.currentTarget.form.reportValidity()) return;
    const next = Math.min(currentStep + 1, 5);
    persistToServer(form, next);
    setCurrentStep(next);
    Swal.fire({ icon: "success", title: "Information saved", text: "Ready for the next section.", timer: 900, showConfirmButton: false });
  }

  async function submitRecommendation(event) {
    event.preventDefault();
    if (!event.currentTarget.form.reportValidity()) return;

    const identifier = normalizeCustomerCode(form.identifier) || createCustomerCode();
    const record = { ...form, identifier, status: "Submitted to Sales Coordinator", submittedAt: new Date().toISOString() };
    const result = await runDatabaseAction("submitRecommendation", { record });

    // Clear draft from both localStorage and backend after successful submission
    const userDraftKey = `${DRAFT_KEY}.${session?.id || "anonymous"}`;
    localStorage.removeItem(userDraftKey);
    localStorage.removeItem(DRAFT_KEY);
    try { await runDatabaseAction("deleteDraft"); } catch { /* ignore */ }

    if (!result.ok) {
      Swal.fire({
        icon: "error",
        title: "Submission failed",
        text: result.error || "The recommendation could not be saved.",
        confirmButtonColor: "#078b4d",
      });
      return;
    }
    Swal.fire({
      icon: "success",
      title: "Recommendation submitted",
      text: "The Sales Coordinator can now review this recommendation.",
      confirmButtonColor: "#078b4d",
    }).then(() => window.location.replace("/kam/dashboard"));
  }

  if (!loaded) return null;

  return (
    <form className="recommendation-form">
      <section className="form-card recommendation-header">
        <h1>New Recommendation Form</h1>
        <StepProgress currentStep={currentStep} />
      </section>
      {currentStep === 1 && <BasicInformationStep form={form} handledByEmail={session.email} onChange={updateForm} onSave={saveDraft} onNext={nextStep} />}
      {currentStep === 2 && <FinancialTermsStep form={form} onChange={updateForm} onSave={saveDraft} onNext={nextStep} onPrevious={() => { persist(1); setCurrentStep(1); }} />}
      {currentStep === 3 && <ContactPersonsStep form={form} onChange={updateForm} onSave={saveDraft} onNext={nextStep} onPrevious={() => { persist(2); setCurrentStep(2); }} />}
      {currentStep === 4 && <ShippingDetailsStep form={form} onChange={updateForm} onSave={saveDraft} onNext={nextStep} onPrevious={() => { persist(3); setCurrentStep(3); }} />}
      {currentStep >= 5 && <RecommendationDetailsStep form={form} onChange={updateForm} onSave={saveDraft} onSubmit={submitRecommendation} onPrevious={() => { persist(4); setCurrentStep(4); }} />}
    </form>
  );
}
