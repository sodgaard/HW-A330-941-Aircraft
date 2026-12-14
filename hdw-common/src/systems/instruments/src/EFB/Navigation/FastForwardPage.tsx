// SPDX-License-Identifier: GPL-3.0

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { FastForwardEvents, FastForwardPreview } from '../../../../shared/src/FastForward';
import { useEventBus } from '../Efb';

const formatFuel = (kg: number) => `${Math.round(kg).toLocaleString()} kg`;

export const FastForwardPage = () => {
  const bus = useEventBus();
  const [preview, setPreview] = useState<FastForwardPreview>();
  const [selection, setSelection] = useState('');
  const [message, setMessage] = useState('Loading the active MCDU route…');
  const [pending, setPending] = useState<string>();
  const pendingRequest = useRef<string>();
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const requestId = `${Date.now()}-${Math.random()}`;
    const timeout = window.setTimeout(() => setMessage('The MCDU route is unavailable.'), 4000);
    const subscriber = bus.getSubscriber<FastForwardEvents>();
    const subscription = subscriber.on('a339x_fast_forward_preview').handle((data) => {
      if (data.requestId === requestId) {
        window.clearTimeout(timeout);
        setPreview(data);
        setMessage(data.message ?? '');
      }
    });
    bus.getPublisher<FastForwardEvents>().pub('a339x_fast_forward_preview_request', requestId, true, false);
    return () => {
      window.clearTimeout(timeout);
      subscription.destroy();
    };
  }, [bus, refresh]);

  useEffect(() => {
    const subscription = bus.getSubscriber<FastForwardEvents>().on('a339x_fast_forward_result').handle((result) => {
      if (result.requestId === pendingRequest.current) {
        pendingRequest.current = undefined;
        setPending(undefined);
        setMessage(result.message);
      }
    });
    return () => subscription.destroy();
  }, [bus]);

  useEffect(() => {
    if (!pending) {
      return;
    }
    const timeout = window.setTimeout(() => {
      pendingRequest.current = undefined;
      setPending(undefined);
      setMessage('Fast Forward did not report a result. Check aircraft position and fuel before retrying.');
    }, 20000);
    return () => window.clearTimeout(timeout);
  }, [pending]);

  const waypoint = preview?.waypoints.find(({ index }) => String(index) === selection);

  const execute = () => {
    if (!preview || !waypoint || pendingRequest.current) {
      return;
    }
    pendingRequest.current = preview.requestId;
    setPending(preview.requestId);
    setPreview(undefined);
    setSelection('');
    setMessage(`Fast forwarding to ${waypoint.ident}…`);
    bus.getPublisher<FastForwardEvents>().pub(
      'a339x_fast_forward_execute',
      { requestId: preview.requestId, planVersion: preview.planVersion, waypoint },
      true,
      false,
    );
  };

  return (
    <section className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="font-bold">Fast Forward</h1>
        <Link to="/navigation/navigraph" className="text-theme-highlight">
          Charts
        </Link>
      </header>
      <label className="flex flex-col gap-2">
        Active MCDU waypoint
        <select
          className="rounded border border-theme-accent bg-theme-body p-2"
          value={selection}
          disabled={!!pending || !preview?.waypoints.length}
          onChange={(event) => setSelection(event.target.value)}
        >
          <option value="">Select a waypoint</option>
          {preview?.waypoints.map(({ index, ident }) => (
            <option key={index} value={index}>
              {ident} (leg {index + 1})
            </option>
          ))}
        </select>
      </label>
      {waypoint && (
        <dl className="grid grid-cols-2 gap-3">
          <dt>Estimated fuel burn</dt>
          <dd>{formatFuel(waypoint.burnKg)}</dd>
          <dt>Expected fuel remaining</dt>
          <dd>{formatFuel(waypoint.remainingKg)}</dd>
        </dl>
      )}
      <div className="flex gap-4">
        <button
          type="button"
          className="rounded border border-theme-accent px-4 py-2 disabled:opacity-50"
          disabled={!waypoint || !!pending}
          onClick={execute}
        >
          {waypoint ? `Fast Forward to ${waypoint.ident}` : 'Fast Forward'}
        </button>
        <button
          type="button"
          className="rounded border border-theme-accent px-4 py-2 disabled:opacity-50"
          disabled={!!pending}
          onClick={() => {
            setPreview(undefined);
            setSelection('');
            setMessage('Loading the active MCDU route…');
            setRefresh((value) => value + 1);
          }}
        >
          Refresh route
        </button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
};
