"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { OpenPracticeProps } from "@/lib/props";

interface OpenPracticeForm {
  name: string;
  description: string;
  startDate: string;
  startTime: string;
  endTime: string;
  repeatType: OpenPracticeProps["repeatType"];
  repeatUntil: string;
}

const initialForm: OpenPracticeForm = {
  name: "",
  description: "",
  startDate: "",
  startTime: "",
  endTime: "",
  repeatType: "ONCE",
  repeatUntil: "",
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const getMinimumRepeatUntil = (startDate: string) => {
  if (!startDate) return "";
  const minimumDate = new Date(`${startDate}T00:00:00.000Z`);
  minimumDate.setUTCDate(minimumDate.getUTCDate() + 7);
  return minimumDate.toISOString().slice(0, 10);
};

const OpenPracticePage = ({ initialPractices }: { initialPractices: OpenPracticeProps[] }) => {
  const [practices, setPractices] = useState(initialPractices);
  const [form, setForm] = useState(initialForm);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/admin/open-hang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Unable to create open practice");
      }

      const createdPractice: OpenPracticeProps = await response.json();
      setForm(initialForm);
      setPractices((current) =>
        [...current, createdPractice].sort((a, b) =>
          `${a.startDate}T${a.startTime}`.localeCompare(`${b.startDate}T${b.startTime}`),
        ),
      );
      setSuccessMessage("Open practice session created.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to create open practice");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-dash-page-container">
      <div className="admin-page-header">
        <h1>Open Practice</h1>
      </div>

      <section className="open-practice-section" aria-labelledby="create-open-practice-heading">
        <h2 id="create-open-practice-heading">Create an open practice session</h2>
        <form className="open-practice-form" onSubmit={handleSubmit}>
          <label>
            Session name
            <input name="name" value={form.name} onChange={handleChange} required maxLength={120} />
          </label>

          <label>
            Description <span>(optional)</span>
            <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
          </label>

          <div className="open-practice-form-row">
            <label>
              Date
              <input name="startDate" type="date" value={form.startDate} onChange={handleChange} required />
            </label>
            <label>
              Start time
              <input name="startTime" type="time" value={form.startTime} onChange={handleChange} required />
            </label>
            <label>
              End time
              <input name="endTime" type="time" value={form.endTime} onChange={handleChange} required />
            </label>
          </div>

          <label>
            Schedule
            <select name="repeatType" value={form.repeatType} onChange={handleChange}>
              <option value="ONCE">One time</option>
              <option value="WEEKLY">Repeat weekly</option>
            </select>
          </label>

          {form.repeatType === "WEEKLY" && (
            <label>
              Repeat through
              <input
                name="repeatUntil"
                type="date"
                value={form.repeatUntil}
                min={getMinimumRepeatUntil(form.startDate)}
                onChange={handleChange}
                required
              />
            </label>
          )}

          {formError && <p className="open-practice-message error" role="alert">{formError}</p>}
          {successMessage && <p className="open-practice-message success" role="status">{successMessage}</p>}

          <button className="primary" type="submit" disabled={isSaving}>
            {isSaving ? "Creating..." : "Create open practice"}
          </button>
        </form>
      </section>

      <section className="open-practice-section" aria-labelledby="scheduled-open-practice-heading">
        <h2 id="scheduled-open-practice-heading">Scheduled open practices</h2>
        {practices.length === 0 ? (
          <p className="no-data-message">No open practices scheduled.</p>
        ) : (
          <ul className="open-practice-list">
            {practices.map((practice) => {
              const weekday = new Date(`${practice.startDate}T00:00:00`).toLocaleDateString(undefined, {
                weekday: "long",
              });
              return (
                <li key={practice.id}>
                  <div>
                    <h3>{practice.name}</h3>
                    <p>
                      {formatDate(practice.startDate)} · {practice.startTime}–{practice.endTime}
                    </p>
                    {practice.repeatType === "WEEKLY" && practice.repeatUntil && (
                      <p>Weekly on {weekday} through {formatDate(practice.repeatUntil)}</p>
                    )}
                    {practice.description && <p>{practice.description}</p>}
                  </div>
                  <span className="open-practice-type">
                    {practice.repeatType === "WEEKLY" ? "Weekly" : "One time"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default OpenPracticePage;
