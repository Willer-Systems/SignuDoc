"use client";
import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useEffect, useRef, useState } from "react";

import type { PeopleList, Person, PersonRole } from "@/lib/people";

// Who has an account on this install, and which of them are administrators.
// Administrators only.
//
// The list that arrives stops at five hundred accounts, so finding a person
// is the server's job: what is typed is sent along, and the list on screen
// is the answer to it.

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
/** How long typing has to pause before the list is asked for again. */
const SEARCH_DELAY_MS = 250;
/** With fewer accounts than this, nobody needs to search. */
const SEARCH_FROM_TOTAL = 9;

type PeopleResponse =
  (Partial<PeopleList> & { error?: string; you?: string }) | null;

function readPeopleList(payload: PeopleResponse): PeopleList | null {
  if (!payload || !Array.isArray(payload.people)) {
    return null;
  }

  return {
    administratorCount:
      payload.administratorCount ??
      payload.people.filter((person) => person.role === "admin").length,
    people: payload.people,
    stayingAdministratorCount:
      payload.stayingAdministratorCount ??
      payload.people.filter(
        (person) => person.role === "admin" && !person.closing,
      ).length,
    total: payload.total ?? payload.people.length,
  };
}

export function PeoplePanel({ part11Mode = false }: { part11Mode?: boolean }) {
  function showsPart11(person: Person) {
    return (
      part11Mode ||
      person.hasOpenPart11Signing ||
      person.identityVerifiedAt !== null ||
      person.signingLockedAt !== null
    );
  }

  const [list, setList] = useState<PeopleList | null>(null);
  const [you, setYou] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  // What the list on screen was asked for: `filter`, once typing has paused.
  const [search, setSearch] = useState("");
  // Counts up to have the list asked for again with the same search.
  const [reloads, setReloads] = useState(0);
  // The search as it stands now, for an answer that arrives after it moved.
  const latestSearch = useRef(search);
  // Part 11: the person whose identity is being confirmed, and how.
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [verificationNote, setVerificationNote] = useState("");

  useEffect(() => {
    latestSearch.current = search;
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSearch(filter.trim()),
      SEARCH_DELAY_MS,
    );

    return () => window.clearTimeout(timer);
  }, [filter]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/admin/people?search=${encodeURIComponent(search)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response
          .json()
          .catch(() => null)) as PeopleResponse;
        const loaded = readPeopleList(payload);

        if (!response.ok || !loaded) {
          setError(payload?.error ?? GENERIC_ERROR_MESSAGE);
          return;
        }

        setList(loaded);
        setYou(payload?.you ?? null);
        setError(null);
      })
      .catch((loadError: unknown) => {
        // Leaving the page, or typing on, cancels the request; that is not
        // a failure.
        if (!(
          loadError instanceof DOMException && loadError.name === "AbortError"
        )) {
          setError(GENERIC_ERROR_MESSAGE);
        }
      });

    return () => controller.abort();
  }, [search, reloads]);

  async function changeRole(person: Person, role: PersonRole) {
    if (pendingId) {
      return;
    }

    setPendingId(person.id);
    setError(null);

    try {
      const response = await fetch(
        `/api/admin/people/${encodeURIComponent(person.id)}`,
        {
          body: JSON.stringify({ role, search }),
          headers: { "content-type": "application/json" },
          method: "PATCH",
        },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as PeopleResponse;
      const changed = readPeopleList(payload);

      if (!response.ok || !changed) {
        setError(payload?.error ?? GENERIC_ERROR_MESSAGE);
        return;
      }

      // Having given up the role, this page is no longer theirs to see.
      if (person.id === you && role === "user") {
        window.location.reload();
        return;
      }

      // The search moved on while this was being saved. The list that came
      // back answers the old one, so the list is asked for again.
      if (latestSearch.current !== search) {
        setReloads((count) => count + 1);
        return;
      }

      setList(changed);
    } catch {
      setError(GENERIC_ERROR_MESSAGE);
    } finally {
      setPendingId(null);
    }
  }

  async function resetTwoFactorFor(person: Person) {
    if (pendingId) {
      return;
    }

    setPendingId(person.id);
    setError(null);

    try {
      const response = await fetch(
        `/api/admin/people/${encodeURIComponent(person.id)}/two-factor?search=${encodeURIComponent(search)}`,
        { method: "DELETE" },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as PeopleResponse;
      const changed = readPeopleList(payload);

      if (!response.ok || !changed) {
        setError(payload?.error ?? GENERIC_ERROR_MESSAGE);
        return;
      }

      setResettingId(null);

      if (latestSearch.current !== search) {
        setReloads((count) => count + 1);
        return;
      }

      setList(changed);
    } catch {
      setError(GENERIC_ERROR_MESSAGE);
    } finally {
      setPendingId(null);
    }
  }

  async function changePart11(
    person: Person,
    action: "revoke" | "unlock" | "verify",
  ) {
    if (pendingId) {
      return;
    }

    setPendingId(person.id);
    setError(null);

    try {
      const response = await fetch(
        `/api/admin/people/${encodeURIComponent(person.id)}/part11`,
        {
          body: JSON.stringify({
            action,
            note: action === "verify" ? verificationNote : undefined,
            search,
          }),
          headers: { "content-type": "application/json" },
          method: "POST",
        },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as PeopleResponse;
      const changed = readPeopleList(payload);

      if (!response.ok || !changed) {
        setError(payload?.error ?? GENERIC_ERROR_MESSAGE);
        return;
      }

      setVerifyingId(null);
      setVerificationNote("");

      if (latestSearch.current !== search) {
        setReloads((count) => count + 1);
        return;
      }

      setList(changed);
    } catch {
      setError(GENERIC_ERROR_MESSAGE);
    } finally {
      setPendingId(null);
    }
  }

  const people = list?.people ?? null;
  const administratorCount = list?.administratorCount ?? 0;
  const stayingAdministratorCount = list?.stayingAdministratorCount ?? 0;
  const searching = filter.trim().length > 0 || search.length > 0;
  const canSearch =
    list !== null && (searching || list.total >= SEARCH_FROM_TOTAL);

  return (
    <div className="space-y-5 border-t border-(--border) pt-8">
      <div className="space-y-2">
        <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsPeoplePanel.people}</h3>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.everyoneWithAnAccountHereAdministrators}</p>
      </div>

      {error ? (
        <div className="notice notice-danger" role="alert">
          {error}
        </div>
      ) : null}

      {people === null && !error ? (
        <p className="text-sm text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.loadingPeople}</p>
      ) : null}

      {canSearch ? (
        <label className="grid max-w-sm gap-1.5">
          <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.findAPerson}</span>
          <input
            className="field-input"
            onChange={(event) => setFilter(event.target.value)}
            placeholder={localizedMessages.extracted.componentsSettingsPeoplePanel.nameOrEmail}
            type="search"
            value={filter}
          />
        </label>
      ) : null}

      {people ? (
        <ul aria-label={localizedMessages.extracted.componentsSettingsPeoplePanel.people} className="space-y-3">
          {people.map((person) => {
            const isAdmin = person.role === "admin";
            const isYou = person.id === you;
            // The last administrator who is staying keeps the role, even
            // while one whose account is closing still has it (#208).
            const isLastAdmin =
              isAdmin &&
              (administratorCount <= 1 ||
                (!person.closing && stayingAdministratorCount <= 1));

            return (
              <li
                className="well flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                key={person.id}
              >
                <div className="min-w-0 space-y-1.5">
                  <p className="truncate text-[0.9375rem] font-bold text-(--fg)">
                    {person.name}
                  </p>
                  <p className="truncate text-sm text-(--secondary)">
                    {person.email}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`pill ${isAdmin ? "pill-accent" : "pill-neutral"}`}
                    >
                      {isAdmin ? residualMessages.residualUi.src_components_settings_people_panel.m41646d696e6973747261746f72 : residualMessages.residualUi.src_components_settings_people_panel.m4d656d626572}
                    </span>
                    {isYou ? (
                      <span className="pill pill-neutral">{localizedMessages.extracted.componentsSettingsPeoplePanel.you}</span>
                    ) : null}
                    {!person.emailVerified ? (
                      <span className="pill pill-warning">{localizedMessages.extracted.componentsSettingsPeoplePanel.emailNotConfirmed}</span>
                    ) : null}
                    {person.closing ? (
                      <span className="pill pill-warning">{localizedMessages.extracted.componentsSettingsPeoplePanel.closing}</span>
                    ) : null}
                    {showsPart11(person) ? (
                      person.identityVerifiedAt !== null ? (
                        <span
                          className="pill pill-success"
                          title={person.identityVerificationNote ?? undefined}
                        >{localizedMessages.extracted.componentsSettingsPeoplePanel.identityConfirmed}</span>
                      ) : (
                        <span className="pill pill-neutral">{localizedMessages.extracted.componentsSettingsPeoplePanel.identityNotConfirmed}</span>
                      )
                    ) : null}
                    {person.signingLockedAt !== null ? (
                      <span className="pill pill-danger">{localizedMessages.extracted.componentsSettingsPeoplePanel.signingLocked}</span>
                    ) : null}
                    {person.twoFactorEnabled ? (
                      <span className="pill pill-success">{localizedMessages.extracted.componentsSettingsPeoplePanel.twoStepOn}</span>
                    ) : null}
                  </div>
                  {person.twoFactorEnabled && !isYou ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {resettingId === person.id ? (
                        <>
                          <span className="text-sm text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.turnOffTheirTwoStepSign}</span>
                          <button
                            className="btn-quiet btn-quiet-danger"
                            disabled={pendingId !== null}
                            onClick={() => void resetTwoFactorFor(person)}
                            type="button"
                          >
                            {pendingId === person.id ? residualMessages.residualUi.src_components_settings_people_panel.m526573657474696e672e2e2e : residualMessages.residualUi.src_components_settings_people_panel.m5265736574}
                          </button>
                          <button
                            className="btn-quiet"
                            disabled={pendingId !== null}
                            onClick={() => setResettingId(null)}
                            type="button"
                          >{localizedMessages.extracted.componentsSettingsPeoplePanel.cancel}</button>
                        </>
                      ) : (
                        <button
                          aria-label={`Reset two-step sign-in for ${person.name}`}
                          className="btn-quiet"
                          disabled={pendingId !== null}
                          onClick={() => setResettingId(person.id)}
                          title={localizedMessages.extracted.componentsSettingsPeoplePanel.forSomeoneWhoLostTheirPhone}
                          type="button"
                        >{localizedMessages.extracted.componentsSettingsPeoplePanel.resetTwoStepSignIn}</button>
                      )}
                    </div>
                  ) : null}
                  {/* Envelopes sent in Part 11 mode keep its rules after it is
                      turned off, so the controls stay for anyone they still
                      concern. */}
                  {showsPart11(person) ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {person.identityVerifiedAt === null ? (
                        part11Mode || person.hasOpenPart11Signing ? (
                          <button
                            aria-label={`Confirm ${person.name}'s identity`}
                            className="btn-quiet"
                            disabled={
                              pendingId !== null ||
                              !person.emailVerified ||
                              verifyingId === person.id
                            }
                            onClick={() => {
                              setVerifyingId(person.id);
                              setVerificationNote("");
                            }}
                            type="button"
                          >{localizedMessages.extracted.componentsSettingsPeoplePanel.confirmIdentity}</button>
                        ) : null
                      ) : (
                        <button
                          aria-label={`Take back ${person.name}'s identity confirmation`}
                          className="btn-quiet btn-quiet-danger"
                          disabled={pendingId !== null}
                          onClick={() => void changePart11(person, "revoke")}
                          type="button"
                        >{localizedMessages.extracted.componentsSettingsPeoplePanel.takeBackConfirmation}</button>
                      )}
                      {person.signingLockedAt !== null ? (
                        <button
                          aria-label={`Unlock signing for ${person.name}`}
                          className="btn-quiet"
                          disabled={pendingId !== null}
                          onClick={() => void changePart11(person, "unlock")}
                          type="button"
                        >{localizedMessages.extracted.componentsSettingsPeoplePanel.unlockSigning}</button>
                      ) : null}
                    </div>
                  ) : null}
                  {verifyingId === person.id ? (
                    <div className="grid max-w-md gap-2 pt-2">
                      <label className="grid gap-1.5">
                        <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.howDidYouCheckWhoThis}</span>
                        <input
                          className="field-input"
                          maxLength={500}
                          onChange={(event) =>
                            setVerificationNote(event.target.value)
                          }
                          placeholder={localizedMessages.extracted.componentsSettingsPeoplePanel.forExamplePassportSeenInPerson}
                          value={verificationNote}
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          className="btn-quiet"
                          disabled={
                            pendingId !== null ||
                            verificationNote.trim().length === 0
                          }
                          onClick={() => void changePart11(person, "verify")}
                          type="button"
                        >
                          {pendingId === person.id ? residualMessages.residualUi.src_components_settings_people_panel.m536176696e672e2e2e : residualMessages.residualUi.src_components_settings_people_panel.m53617665}
                        </button>
                        <button
                          className="btn-quiet"
                          disabled={pendingId !== null}
                          onClick={() => setVerifyingId(null)}
                          type="button"
                        >{localizedMessages.extracted.componentsSettingsPeoplePanel.cancel}</button>
                      </div>
                    </div>
                  ) : null}
                </div>

                {isAdmin ? (
                  <button
                    aria-label={`Remove ${person.name} as administrator`}
                    className="btn-quiet btn-quiet-danger shrink-0"
                    disabled={pendingId !== null || isLastAdmin}
                    onClick={() => void changeRole(person, "user")}
                    title={
                      isLastAdmin
                        ? administratorCount <= 1
                          ? residualMessages.residualUi.src_components_settings_people_panel.m54686572652068617320746f206265206174206c65617374206f6e652061646d696e6973747261746f722e
                          : residualMessages.residualUi.src_components_settings_people_panel.m54686572652068617320746f206265206174206c65617374206f6e652061646d696e6973747261746f722077686f7365206163636f756e742069732073746179696e672e204d616b6520736f6d656f6e6520656c736520616e2061646d696e6973747261746f722066697273742e
                        : undefined
                    }
                    type="button"
                  >
                    {pendingId === person.id
                      ? residualMessages.residualUi.src_components_settings_people_panel.m536176696e672e2e2e
                      : residualMessages.residualUi.src_components_settings_people_panel.m52656d6f76652061732061646d696e6973747261746f72}
                  </button>
                ) : (
                  <button
                    aria-label={`Make ${person.name} an administrator`}
                    className="btn-quiet shrink-0"
                    disabled={
                      pendingId !== null ||
                      !person.emailVerified ||
                      person.closing
                    }
                    onClick={() => void changeRole(person, "admin")}
                    type="button"
                  >
                    {pendingId === person.id
                      ? residualMessages.residualUi.src_components_settings_people_panel.m536176696e672e2e2e
                      : residualMessages.residualUi.src_components_settings_people_panel.m4d616b652061646d696e6973747261746f72}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      {people && people.length === 0 ? (
        <p className="text-sm text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.nobodyMatchesThat}</p>
      ) : null}

      {list && list.total > list.people.length ? (
        <p className="text-sm text-(--secondary)">{localizedMessages.extracted.componentsSettingsPeoplePanel.showingTheFirst}{list.people.length}{localizedMessages.extracted.componentsSettingsPeoplePanel.of}{list.total}{localizedMessages.extracted.componentsSettingsPeoplePanel.typePartOfANameOr}</p>
      ) : null}
    </div>
  );
}
