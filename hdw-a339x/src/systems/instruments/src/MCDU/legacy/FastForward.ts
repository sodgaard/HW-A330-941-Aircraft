// SPDX-License-Identifier: GPL-3.0

import { LegType } from '@flybywiresim/fbw-sdk';
import { EventBus, GeoPoint, UnitType } from '@microsoft/msfs-sdk';
import type {
  FastForwardEvents,
  FastForwardRequest,
  FastForwardWaypoint,
} from '../../../../../../../build-common/src/systems/shared/src/FastForward';
import { FmgcFlightPhase } from '@shared/flightphase';
import type { FMCMainDisplay } from './A32NX_FMCMainDisplay';

const PREFIX = 'L:A339X_FAST_FORWARD_';
const read = (name: string, unit = 'number'): number => SimVar.GetSimVarValue(name, unit);
const write = (name: string, value: number) => SimVar.SetSimVarValue(PREFIX + name, 'number', value);
const requestResult = (name: string) => read(PREFIX + name);
const fuelOnBoard = () => read('FUEL TOTAL QUANTITY WEIGHT', 'kilograms');
const position = () => new GeoPoint(read('PLANE LATITUDE', 'degrees'), read('PLANE LONGITUDE', 'degrees'));
const distanceNm = (first: GeoPoint, second: GeoPoint) =>
  UnitType.GA_RADIAN.convertTo(first.distance(second), UnitType.NMILE);

async function waitFor(check: () => boolean, timeout = 5000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (check()) {
      return true;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function requestNative(name: string, command: number) {
  await write(name, 0);
  await write(name, command);
  return (await waitFor(() => [2, -1].includes(requestResult(name)))) && requestResult(name) === 2;
}

interface Target extends FastForwardWaypoint {
  point: GeoPoint;
  course: number;
}

export class FastForward {
  private busy = false;

  constructor(private readonly fms: FMCMainDisplay, bus: EventBus) {
    const subscriber = bus.getSubscriber<FastForwardEvents>();
    const publisher = bus.getPublisher<FastForwardEvents>();
    subscriber.on('a339x_fast_forward_preview_request').handle((requestId) => {
      const { planVersion, targets, message } = this.getTargets();
      const waypoints = targets.map(({ index, ident, burnKg, remainingKg }) => ({ index, ident, burnKg, remainingKg }));
      publisher.pub('a339x_fast_forward_preview', { requestId, planVersion, waypoints, message }, true, false);
    });
    subscriber.on('a339x_fast_forward_execute').handle(async (request) => {
      const message = await this.execute(request);
      publisher.pub('a339x_fast_forward_result', { requestId: request.requestId, message }, true, false);
    });
  }

  private getTargets(): { planVersion: number; targets: Target[]; message?: string } {
    const service = this.fms.flightPlanService;
    const unavailable = { planVersion: -1, targets: [] };
    if (this.busy) {
      return { ...unavailable, message: 'A jump is already in progress.' };
    }
    if (
      this.fms.flightPhaseManager.phase !== FmgcFlightPhase.Cruise ||
      read('SIM ON GROUND', 'bool') ||
      read('IS SLEW ACTIVE', 'bool') ||
      read('SIMULATION RATE') !== 1 ||
      read('L:A32NX_FMA_LATERAL_MODE') !== 20 ||
      read('L:A32NX_REFUEL_STARTED_BY_USR', 'bool')
    ) {
      return { ...unavailable, message: 'Fast Forward is available in cruise with managed NAV at 1× sim rate.' };
    }
    if (!service.hasActive || service.hasTemporary) {
      return { ...unavailable, message: 'Insert an active flight plan before using Fast Forward.' };
    }
    const plan = service.active;
    const profile = this.fms.guidanceController?.vnavDriver.mcduProfile;
    if (!profile?.isReadyToDisplay) {
      return { ...unavailable, message: 'Waiting for MCDU fuel predictions. Refresh the route to try again.' };
    }

    const targets: Target[] = [];
    const currentFuel = fuelOnBoard();
    const currentAltitude = read('INDICATED ALTITUDE', 'feet');
    const currentPosition = position();
    const legs = plan.allLegs;
    for (let index = plan.activeLegIndex; index < plan.destinationLegIndex; index++) {
      const leg = legs[index];
      if (!leg || leg.isDiscontinuity === true || [LegType.HA, LegType.HF, LegType.HM].includes(leg.definition.type)) {
        break;
      }
      const previous = legs[index - 1];
      const prediction = profile.waypointPredictions.get(index);
      if (
        leg.definition.type !== LegType.TF ||
        previous?.isDiscontinuity !== false ||
        !prediction ||
        !(prediction.distanceFromAircraft >= 10) ||
        !((prediction.distanceToTopOfDescent ?? 0) > 0) ||
        Math.abs(prediction.altitude - currentAltitude) > 500
      ) {
        continue;
      }
      const from = previous.terminationWaypoint()?.location;
      const to = leg.terminationWaypoint();
      if (!from || !to?.location) {
        continue;
      }
      const remainingKg = UnitType.POUND.convertTo(prediction.estimatedFuelOnBoard, UnitType.KILOGRAM);
      const burnKg = currentFuel - remainingKg;
      const fix = new GeoPoint(to.location.lat, to.location.long);
      const origin = new GeoPoint(from.lat, from.long);
      const inboundDistance = distanceNm(fix, origin);
      if (!(remainingKg > 0 && burnKg >= 50 && inboundDistance > 4)) {
        continue;
      }
      const point = fix.offset(fix.bearingTo(origin), UnitType.NMILE.convertTo(2, UnitType.GA_RADIAN), new GeoPoint(0, 0));
      if (distanceNm(currentPosition, point) > 5) {
        targets.push({ index, ident: to.ident, burnKg, remainingKg, point, course: point.bearingTo(fix) });
      }
    }
    return {
      planVersion: plan.version,
      targets,
      message: targets.length ? undefined : 'There are no eligible cruise waypoints ahead before top of descent.',
    };
  }

  private async execute(request: FastForwardRequest): Promise<string> {
    const { planVersion, targets, message } = this.getTargets();
    const target = targets.find(({ index, ident }) => index === request.waypoint.index && ident === request.waypoint.ident);
    if (
      !target ||
      planVersion !== request.planVersion ||
      Math.abs(target.burnKg - request.waypoint.burnKg) > 100 ||
      Math.abs(target.remainingKg - request.waypoint.remainingKg) > 100
    ) {
      return message ?? 'The route or fuel estimate changed. Refresh and select the waypoint again.';
    }

    const plan = this.fms.flightPlanService.active;
    const firstLeg = plan.activeLegIndex;
    const route = plan.allLegs.slice(firstLeg, target.index + 1);
    this.busy = true;
    try {
      await write('FUEL_TARGET_KG', target.remainingKg);
      if (!(await requestNative('FUEL_REQUEST', 3))) {
        return 'The fuel system could not accept the estimated fuel adjustment.';
      }
      await Promise.all([
        write('LATITUDE', target.point.lat),
        write('LONGITUDE', target.point.lon),
        write('ALTITUDE', read('PLANE ALTITUDE', 'feet')),
        write('PITCH', -read('PLANE PITCH DEGREES', 'degrees')),
        write('HEADING', target.course),
      ]);
      if (plan.version !== planVersion) {
        return 'The active flight plan changed. Refresh and select the waypoint again.';
      }
      if (
        !(await requestNative('POSITION_REQUEST', 1)) ||
        !(await waitFor(() => distanceNm(position(), target.point) < 0.8, 3000))
      ) {
        return 'The simulator did not confirm the jump. Check your position before retrying.';
      }

      if (
        this.fms.flightPlanService.active !== plan ||
        plan.activeLegIndex > target.index ||
        route.some((leg, offset) => plan.allLegs[firstLeg + offset] !== leg)
      ) {
        return 'The aircraft moved while the flight plan changed. Check the active leg and fuel.';
      }
      while (plan.activeLegIndex < target.index) {
        plan.sequence();
      }
      this.fms.guidanceController?.vnavDriver.invalidateFlightPlanProfile();

      if (
        !(await requestNative('FUEL_REQUEST', 1)) ||
        !(await waitFor(() => Math.abs(fuelOnBoard() - target.remainingKg) < 50, 2000))
      ) {
        return 'The aircraft moved, but the fuel adjustment could not be verified. Check fuel on board.';
      }
      if (read('L:A32NX_FMA_LATERAL_MODE') !== 20) {
        return `Fast Forward complete. Re-engage managed NAV for ${target.ident}.`;
      }
      return `Fast Forward complete. Now approaching ${target.ident}.`;
    } catch (error) {
      console.error('A339X Fast Forward failed', error);
      return 'Fast Forward was interrupted. Check aircraft position, active leg and fuel.';
    } finally {
      await Promise.allSettled([write('POSITION_REQUEST', 0), write('FUEL_REQUEST', 0)]);
      this.busy = false;
    }
  }
}
