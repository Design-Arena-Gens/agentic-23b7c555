/* eslint-disable react-hooks/exhaustive-deps */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

interface AgentEmail {
  id: string;
  sender: string;
  senderName: string;
  subject: string;
  body: string;
  receivedAt: string;
  status: string;
  category?: string;
  requiresHuman?: boolean;
}

interface FollowUp {
  id: string;
  emailId: string;
  runAt: string;
  note: string;
  status: string;
}

interface LogEntry {
  id: string;
  emailId: string;
  type: string;
  detail: string;
  timestamp: string;
  followUpScheduled?: boolean;
}

interface MemoryEntry {
  id: string;
  key: string;
  value: string;
  updatedAt: string;
}

interface SentDraft {
  emailId: string;
  subject: string;
  body: string;
  tone: string;
  confidence: number;
  clarificationNeeded?: boolean;
  timestamp: string;
}

interface CalendarEvent {
  id: string;
  emailId: string;
  title: string;
  start: string;
  end: string;
  attendees: string[];
  status: string;
}

interface AgentResult {
  handledEmails: Array<{
    email: AgentEmail;
    action: string;
    notes?: string;
  }>;
}

interface AgentState {
  emails: AgentEmail[];
  followUps: FollowUp[];
  logs: LogEntry[];
  memories: MemoryEntry[];
  sent: SentDraft[];
  calendar: CalendarEvent[];
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: 'short',
  });

const toneLabel = (tone?: string) => {
  if (!tone) return 'Neutral';
  return `${tone.charAt(0).toUpperCase()}${tone.slice(1)}`;
};

export const AgentDashboard = () => {
  const [state, setState] = useState<AgentState>();
  const [running, setRunning] = useState(false);
  const [auto, setAuto] = useState(true);
  const [lastResult, setLastResult] = useState<AgentResult>();
  const [lastRunAt, setLastRunAt] = useState<string>();
  const [error, setError] = useState<string>();

  const fetchState = useCallback(async () => {
    const response = await fetch('/api/agent', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('Failed to fetch agent state');
    }
    const data = (await response.json()) as AgentState;
    setState(data);
  }, []);

  const runCycle = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setError(undefined);
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        throw new Error('Agent run failed');
      }
      const data = (await response.json()) as { result: AgentResult; state: AgentState };
      setLastResult(data.result);
      setState(data.state);
      setLastRunAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setRunning(false);
    }
  }, [running]);

  useEffect(() => {
    fetchState().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!auto) return;
    const interval = setInterval(() => {
      runCycle().catch((err) => setError(err.message));
    }, 120000);
    return () => clearInterval(interval);
  }, [auto, runCycle]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchState().catch(() => undefined);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchState]);

  const unread = useMemo(
    () => state?.emails.filter((email) => email.status === 'unread') ?? [],
    [state],
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Email Agent Control Room</h1>
            <p className="text-sm text-slate-500">
              Autonomous assistant that triages, replies, and schedules follow-ups.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={auto}
                onChange={(event) => setAuto(event.target.checked)}
                className="h-4 w-4 cursor-pointer"
              />
              Auto mode
            </label>
            <button
              type="button"
              onClick={() => runCycle()}
              disabled={running}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {running ? 'Processing…' : 'Run Agent Now'}
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <div className="rounded-md border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase text-slate-500">Unread</p>
            <p className="text-2xl font-semibold text-slate-900">{unread.length}</p>
          </div>
          <div className="rounded-md border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase text-slate-500">Follow-ups</p>
            <p className="text-2xl font-semibold text-slate-900">{state?.followUps.length ?? 0}</p>
          </div>
          <div className="rounded-md border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase text-slate-500">Last run</p>
            <p className="text-sm text-slate-900">
              {lastRunAt ? formatDate(lastRunAt) : 'Not run yet'}
            </p>
          </div>
        </div>
        {error && (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {lastResult && lastResult.handledEmails.length > 0 && (
          <div className="mt-6 rounded-md border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <p className="font-medium">Recent run</p>
            <ul className="mt-2 space-y-1">
              {lastResult.handledEmails.map((item) => (
                <li key={item.email.id}>
                  <span className="font-semibold">{item.action.toUpperCase()}</span>{' '}
                  {item.email.subject} — {item.email.senderName}
                  {item.notes ? ` (${item.notes})` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Inbox</h2>
          <div className="mt-4 space-y-4">
            {state?.emails.map((email) => (
              <article
                key={email.id}
                className="rounded-md border border-slate-100 bg-slate-50 p-4 shadow-inner"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    {email.category ?? 'unclassified'}
                  </span>
                  <span className="rounded bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
                    {email.status}
                  </span>
                  {email.requiresHuman && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
                      Needs human review
                    </span>
                  )}
                  <span className="ml-auto text-xs text-slate-500">{formatDate(email.receivedAt)}</span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900">{email.subject}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  From {email.senderName} &lt;{email.sender}&gt;
                </p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {email.body}
                </p>
              </article>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Sent</h2>
            <div className="mt-3 space-y-3">
              {state?.sent.length ? (
                state.sent.map((draft) => (
                  <div key={draft.timestamp} className="rounded border border-slate-100 p-3">
                    <p className="text-xs uppercase text-slate-500">
                      {formatDate(draft.timestamp)} • {toneLabel(draft.tone)} tone •{' '}
                      {(draft.confidence * 100).toFixed(0)}% confidence
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{draft.subject}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{draft.body}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No outgoing messages yet.</p>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Follow-ups</h2>
            <div className="mt-3 space-y-3">
              {state?.followUps.length ? (
                state.followUps.map((task) => (
                  <div key={task.id} className="rounded border border-slate-100 p-3">
                    <p className="text-xs uppercase text-slate-500">
                      {task.status} • {formatDate(task.runAt)}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{task.note}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No follow-ups scheduled.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Live Log</h2>
          <div className="mt-3 space-y-3">
            {state?.logs.length ? (
              state.logs.map((log) => (
                <div key={log.id} className="rounded border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">
                    {formatDate(log.timestamp)} • {log.type}
                  </p>
                  <p className="text-sm text-slate-700">{log.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No recent activity.</p>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Memory</h2>
          <div className="mt-3 space-y-3">
            {state?.memories.length ? (
              state.memories.map((memory) => (
                <div key={memory.id} className="rounded border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">
                    {memory.key} • updated {formatDate(memory.updatedAt)}
                  </p>
                  <p className="text-sm text-slate-700">{memory.value}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No stored preferences yet.</p>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Calendar Holds</h2>
          <div className="mt-3 space-y-3">
            {state?.calendar.length ? (
              state.calendar.map((event) => (
                <div key={event.id} className="rounded border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">
                    {event.status} • {formatDate(event.start)} – {formatDate(event.end)}
                  </p>
                  <p className="text-sm font-medium text-slate-900">{event.title}</p>
                  <p className="text-xs text-slate-600">Attendees: {event.attendees.join(', ')}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No events scheduled yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
