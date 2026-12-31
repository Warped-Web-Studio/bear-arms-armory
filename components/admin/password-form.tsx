"use client";

import { useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";

const auth = createAuthClient();

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("newPassword") !== data.get("confirmation")) {
      setFeedback("Enter the same new password in both fields.");
      return;
    }
    setPending(true);
    setFeedback("");
    try {
      const result = await auth.changePassword({
        currentPassword: String(data.get("currentPassword")),
        newPassword: String(data.get("newPassword")),
        revokeOtherSessions: true,
      });
      if (result.error) {
        if (result.error.status === 429)
          setFeedback("Too many attempts. Wait a minute and try again.");
        else if (result.error.status === 401)
          setFeedback("Sign in again, then retry your change.");
        else
          setFeedback(
            "Couldn’t change your password. Check your current password and try again.",
          );
        return;
      }
      form.reset();
      setFeedback(
        "Password changed. Your other sessions have been signed out.",
      );
    } catch {
      setFeedback("Account settings are temporarily unavailable. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="editor">
      <h2>Change password</h2>
      <div className="field">
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="new-password">New password (14–128 characters)</label>
        <input
          id="new-password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={14}
          maxLength={128}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="confirmation">Confirm new password</label>
        <input
          id="confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>
      <button className="button button-dark" disabled={pending}>
        {pending ? "Saving…" : "Change password"}
      </button>
      <p role="status">{feedback}</p>
    </form>
  );
}
