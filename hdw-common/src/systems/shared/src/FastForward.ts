// SPDX-License-Identifier: GPL-3.0

export interface FastForwardWaypoint {
  index: number;
  ident: string;
  burnKg: number;
  remainingKg: number;
}

export interface FastForwardPreview {
  requestId: string;
  planVersion: number;
  waypoints: FastForwardWaypoint[];
  message?: string;
}

export interface FastForwardRequest {
  requestId: string;
  planVersion: number;
  waypoint: FastForwardWaypoint;
}

export interface FastForwardEvents {
  a339x_fast_forward_preview_request: string;
  a339x_fast_forward_preview: FastForwardPreview;
  a339x_fast_forward_execute: FastForwardRequest;
  a339x_fast_forward_result: { requestId: string; message: string };
}
