import { useState, useCallback } from "react";
import { AppState, Contact } from "../types";

export function useContacts(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>,
  isMutating: boolean,
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>
) {
  const handleAddContact = useCallback(async (
    name: string,
    relationship: string,
    voiceIntro: string,
    avatarBase64: string | null
  ) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, relationship, voiceIntro, avatarBase64 }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to add family contact.");
      }
    } catch (err: any) {
      console.error("Failed to add contact:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleUpdateContact = useCallback(async (
    id: string,
    updates: { name?: string; relationship?: string; voiceIntro?: string; avatarBase64?: string | null; bgColor?: string }
  ) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/contacts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to update contact");
      }
    } catch (err: any) {
      console.error("Failed to update contact:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleDeleteContact = useCallback(async (id: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/contacts/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to delete contact:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  return { handleAddContact, handleUpdateContact, handleDeleteContact };
}
