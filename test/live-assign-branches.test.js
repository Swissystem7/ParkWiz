const { test } = require('node:test');
const assert = require('node:assert/strict');
const liveAssign = require('../src/lib/live-assign');

function spotById(state, spotId) {
  return state.spots.find(s => s.id === spotId);
}

function driverById(state, driverId) {
  return state.drivers.find(d => d.id === driverId);
}

test('live-assign branches: route with unknown spot aisle has no legal path', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const driver = { x: 100, y: 120, aisleId: 'aisle-1', speed: 5 };
  const spot = { accessX: 300, accessY: 120, aisleId: 'aisle-missing', turnDirection: 'left' };

  const route = liveAssign.calculateRouteToSpot(driver, spot, lotConfig);

  assert.equal(route.routeDistance, Infinity);
  assert.equal(route.etaSeconds, Infinity);
  assert.equal(route.isDirect, false);
  assert.ok(Number.isFinite(route.straightDistance));
  assert.ok(route.straightDistance > 0);
});

test('live-assign branches: west aisle direct approach and passed spot loop', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotB5 = lotConfig.spots.find(s => s.id === 'B5');
  assert.ok(spotB5);

  const approaching = { x: 600, y: 260, aisleId: 'aisle-2', direction: 'W', speed: 5 };
  const directRoute = liveAssign.calculateRouteToSpot(approaching, spotB5, lotConfig);
  assert.equal(directRoute.isDirect, true);
  assert.equal(directRoute.routeDistance, 142);
  assert.equal(directRoute.etaSeconds, 28);

  const passed = { x: 200, y: 260, aisleId: 'aisle-2', direction: 'W', speed: 5 };
  const loopRoute = liveAssign.calculateRouteToSpot(passed, spotB5, lotConfig);
  assert.equal(loopRoute.isDirect, false);
  assert.equal(loopRoute.routeDistance, 1358);
  assert.equal(loopRoute.etaSeconds, 272);
});

test('live-assign branches: east aisle passed spot takes the long loop route', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotC2 = lotConfig.spots.find(s => s.id === 'C2');
  assert.ok(spotC2);

  const passed = { x: 500, y: 400, aisleId: 'aisle-3', direction: 'E', speed: 5 };
  const route = liveAssign.calculateRouteToSpot(passed, spotC2, lotConfig);

  assert.equal(route.isDirect, false);
  assert.equal(route.routeDistance, 1168);
  assert.ok(route.etaSeconds >= 2);
});

test('live-assign branches: routes between different aisles stay finite and indirect', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const cases = [
    { aisleId: 'aisle-1', x: 200, spotId: 'B3' },
    { aisleId: 'aisle-2', x: 400, spotId: 'C3' },
    { aisleId: 'aisle-1', x: 200, spotId: 'C3' },
    { aisleId: 'aisle-3', x: 300, spotId: 'A3' },
    { aisleId: 'aisle-2', x: 400, spotId: 'A3' },
    { aisleId: 'aisle-3', x: 300, spotId: 'B3' }
  ];

  for (const item of cases) {
    const spot = lotConfig.spots.find(s => s.id === item.spotId);
    assert.ok(spot, item.spotId);
    const driver = { x: item.x, y: 120, aisleId: item.aisleId, speed: 5 };
    const route = liveAssign.calculateRouteToSpot(driver, spot, lotConfig);
    assert.equal(route.isDirect, false, item.aisleId + ' to ' + item.spotId);
    assert.ok(Number.isFinite(route.routeDistance), item.spotId);
    assert.ok(route.routeDistance > 0, item.spotId);
    assert.ok(Number.isFinite(route.etaSeconds), item.spotId);
    assert.ok(route.etaSeconds >= 2, item.spotId);
  }
});

test('live-assign branches: unknown driver aisle falls back to first aisle', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotA4 = lotConfig.spots.find(s => s.id === 'A4');
  assert.ok(spotA4);

  const driver = { x: 150, y: 120, aisleId: 'aisle-missing', speed: 5 };
  const route = liveAssign.calculateRouteToSpot(driver, spotA4, lotConfig);

  assert.equal(route.isDirect, true);
  assert.equal(route.routeDistance, 114);
  assert.equal(route.etaSeconds, 23);
});

test('live-assign branches: missing or zero speed uses the default speed', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotA4 = lotConfig.spots.find(s => s.id === 'A4');
  assert.ok(spotA4);

  const noSpeed = { x: 150, y: 120, aisleId: 'aisle-1' };
  const zeroSpeed = { x: 150, y: 120, aisleId: 'aisle-1', speed: 0 };

  assert.equal(liveAssign.calculateRouteToSpot(noSpeed, spotA4, lotConfig).etaSeconds, 23);
  assert.equal(liveAssign.calculateRouteToSpot(zeroSpeed, spotA4, lotConfig).etaSeconds, 23);
});

test('live-assign branches: candidate selection picks the smallest ETA', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotA6 = lotConfig.spots.find(s => s.id === 'A6');
  assert.ok(spotA6);

  const drivers = [
    { id: 'near-slow', x: 340, y: 120, aisleId: 'aisle-1', speed: 1, status: 'searching' },
    { id: 'far-fast', x: 120, y: 120, aisleId: 'aisle-1', speed: 20, status: 'searching' },
    { id: 'far-slow', x: 100, y: 120, aisleId: 'aisle-1', speed: 5, status: 'searching' }
  ];

  const candidate = liveAssign.findBestDriverForSpot(spotA6, drivers, lotConfig);

  assert.ok(candidate);
  assert.equal(candidate.driver.id, 'far-fast');
  assert.equal(candidate.etaSeconds, 12);
  assert.equal(candidate.route.isDirect, true);
});

test('live-assign branches: candidate selection breaks ETA ties by route distance', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotA6 = lotConfig.spots.find(s => s.id === 'A6');
  assert.ok(spotA6);

  const drivers = [
    { id: 'long-route', x: 260, y: 120, aisleId: 'aisle-1', speed: 10, status: 'searching' },
    { id: 'short-route', x: 310, y: 120, aisleId: 'aisle-1', speed: 5, status: 'searching' }
  ];

  const candidate = liveAssign.findBestDriverForSpot(spotA6, drivers, lotConfig);

  assert.ok(candidate);
  assert.equal(candidate.driver.id, 'short-route');
  assert.equal(candidate.etaSeconds, 10);
  assert.equal(candidate.routeDistance, 50);
});

test('live-assign branches: candidate selection skips excluded and ineligible drivers', () => {
  const lotConfig = liveAssign.createDefaultLotConfig();
  const spotA6 = lotConfig.spots.find(s => s.id === 'A6');
  assert.ok(spotA6);

  assert.equal(liveAssign.findBestDriverForSpot(spotA6, [], lotConfig), null);

  const drivers = [
    { id: 'best', x: 340, y: 120, aisleId: 'aisle-1', speed: 5, status: 'searching' },
    { id: 'second', x: 300, y: 120, aisleId: 'aisle-1', speed: 5, status: 'searching' },
    { id: 'busy', x: 350, y: 120, aisleId: 'aisle-1', speed: 5, status: 'navigating' },
    { id: 'taken', x: 350, y: 120, aisleId: 'aisle-1', speed: 5, status: 'searching', assignedSpotId: 'A1' }
  ];

  const skipped = liveAssign.findBestDriverForSpot(spotA6, drivers, lotConfig, ['best']);
  assert.ok(skipped);
  assert.equal(skipped.driver.id, 'second');

  const noneLeft = liveAssign.findBestDriverForSpot(spotA6, drivers, lotConfig, ['best', 'second']);
  assert.equal(noneLeft, null);
});

test('live-assign branches: forced driver assignment uses that driver', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'C2').status = 'free';

  const assignment = liveAssign.assignSpot(state, 'C2', 'driver-2');

  assert.ok(assignment);
  assert.equal(assignment.driverId, 'driver-2');
  assert.deepEqual(assignment.history, ['driver-2']);
  assert.equal(assignment.status, 'pending_confirmation');
  assert.ok(Number.isFinite(assignment.routeDistance));
  assert.equal(spotById(state, 'C2').status, 'assigned');
  assert.equal(driverById(state, 'driver-2').status, 'assigned');
  assert.equal(driverById(state, 'driver-2').assignedSpotId, 'C2');
  assert.equal(state.metrics.totalAssignments, 1);
  assert.equal(state.auditLog[0].type, 'ASSIGNMENT_CREATED');
});

test('live-assign branches: forced unknown driver leaves the spot free', () => {
  const state = liveAssign.createAssignmentState();

  const assignment = liveAssign.assignSpot(state, 'C2', 'driver-missing');

  assert.equal(assignment, null);
  assert.equal(spotById(state, 'C2').status, 'free');
  assert.equal(state.activeAssignments['C2'], undefined);
  assert.equal(state.metrics.totalAssignments, 0);
  assert.equal(state.auditLog.length, 0);
});

test('live-assign branches: assignSpot handles unknown spot and no eligible driver', () => {
  const state = liveAssign.createAssignmentState();
  assert.equal(liveAssign.assignSpot(state, 'Z9'), null);
  assert.equal(state.auditLog.length, 0);

  spotById(state, 'A3').status = 'free';
  for (const driver of state.drivers) driver.status = 'navigating';

  const assignment = liveAssign.assignSpot(state, 'A3');

  assert.equal(assignment, null);
  assert.equal(spotById(state, 'A3').status, 'free');
  assert.equal(state.activeAssignments['A3'], undefined);
  assert.equal(state.metrics.totalAssignments, 0);
  assert.equal(state.auditLog.length, 0);
});

test('live-assign branches: assignSpot rejects a driver who took a spot during selection', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'A3').status = 'free';
  const driver = driverById(state, 'driver-1');

  // The getter returns free on the first read and taken on the next read.
  // This stands in for a driver who gets a spot between selection and the check.
  let reads = 0;
  Object.defineProperty(driver, 'assignedSpotId', {
    configurable: true,
    enumerable: true,
    // Getter only: if assignSpot tried to write the driver after detecting the race,
    // strict-mode code would throw here instead of silently succeeding.
    get() {
      reads++;
      return reads > 1 ? 'A1' : undefined;
    }
  });

  const assignment = liveAssign.assignSpot(state, 'A3', 'driver-1');

  assert.equal(assignment, null);
  assert.ok(reads >= 2);
  assert.equal(state.activeAssignments['A3'], undefined);
  assert.equal(state.metrics.totalAssignments, 0);

  delete driver.assignedSpotId;
});

test('live-assign branches: timeout with no other free driver returns the spot to free', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'B4').status = 'free';

  const first = liveAssign.assignSpot(state, 'B4');
  assert.ok(first);

  for (const driver of state.drivers) {
    if (driver.id !== first.driverId) driver.status = 'navigating';
  }

  const next = liveAssign.handleTimeout(state, 'B4');

  assert.equal(next, null);
  assert.equal(spotById(state, 'B4').status, 'free');
  assert.equal(state.activeAssignments['B4'], undefined);
  assert.equal(state.auditLog[0].type, 'SPOT_FREE');
  assert.equal(state.auditLog[1].type, 'ASSIGNMENT_TIMEOUT');
  assert.equal(driverById(state, first.driverId).status, 'searching');
  assert.equal(driverById(state, first.driverId).assignedSpotId, undefined);
  assert.equal(state.metrics.timedOutAssignments, 1);
});

test('live-assign branches: timeout guards reject missing or confirmed assignments', () => {
  const state = liveAssign.createAssignmentState();
  assert.equal(liveAssign.handleTimeout(state, 'A1'), null);
  assert.equal(state.metrics.timedOutAssignments, 0);
  assert.equal(state.auditLog.length, 0);

  spotById(state, 'C1').status = 'free';
  const assignment = liveAssign.assignSpot(state, 'C1');
  assert.ok(assignment);
  assert.equal(liveAssign.confirmAssignment(state, 'C1'), true);

  assert.equal(liveAssign.handleTimeout(state, 'C1'), null);
  assert.equal(state.metrics.timedOutAssignments, 0);
  assert.equal(state.activeAssignments['C1'].status, 'confirmed');
});

test('live-assign branches: confirm guards and missing search start time', () => {
  const state = liveAssign.createAssignmentState();
  assert.equal(liveAssign.confirmAssignment(state, 'A1'), false);

  spotById(state, 'C1').status = 'free';
  const assignment = liveAssign.assignSpot(state, 'C1');
  assert.ok(assignment);

  const driver = driverById(state, assignment.driverId);
  delete driver.searchStartedAt;

  assert.equal(liveAssign.confirmAssignment(state, 'C1'), true);
  assert.deepEqual(state.metrics.completedSearchTimes, [5]);
  assert.equal(liveAssign.confirmAssignment(state, 'C1'), false);
  assert.equal(state.metrics.successfulAssignments, 1);
});

test('live-assign branches: confirm and timeout tolerate missing spot and driver records', () => {
  const state = liveAssign.createAssignmentState();
  state.activeAssignments['Z9'] = {
    spotId: 'Z9',
    driverId: 'ghost-driver',
    driverName: 'Ghost',
    history: ['ghost-driver'],
    status: 'pending_confirmation'
  };

  assert.equal(liveAssign.confirmAssignment(state, 'Z9'), true);
  assert.equal(state.metrics.successfulAssignments, 1);
  assert.deepEqual(state.metrics.completedSearchTimes, []);
  assert.equal(state.auditLog[0].type, 'ASSIGNMENT_CONFIRMED');

  const timedOutState = liveAssign.createAssignmentState();
  timedOutState.activeAssignments['Z9'] = {
    spotId: 'Z9',
    driverId: 'ghost-driver',
    driverName: 'Ghost',
    history: ['ghost-driver'],
    status: 'pending_confirmation'
  };
  for (const driver of timedOutState.drivers) driver.status = 'navigating';

  assert.equal(liveAssign.handleTimeout(timedOutState, 'Z9'), null);
  assert.equal(timedOutState.auditLog[0].type, 'SPOT_FREE');
  assert.equal(timedOutState.metrics.timedOutAssignments, 1);
});

test('live-assign branches: foreign car in a spot with no assignment is only logged', () => {
  const state = liveAssign.createAssignmentState();

  const result = liveAssign.handleForeignCarTakeover(state, 'B2');

  assert.equal(result, null);
  assert.equal(spotById(state, 'B2').status, 'occupied_foreign');
  assert.equal(state.metrics.foreignCarTakeovers, 1);
  assert.equal(state.auditLog[0].type, 'FOREIGN_CAR_DETECTED');
  assert.equal(Object.keys(state.activeAssignments).length, 0);
  assert.ok(state.drivers.every(driver => driver.status === 'searching'));
});

test('live-assign branches: foreign car takeover rejects an unknown spot', () => {
  const state = liveAssign.createAssignmentState();

  assert.equal(liveAssign.handleForeignCarTakeover(state, 'Z9'), null);
  assert.equal(state.metrics.foreignCarTakeovers, 0);
  assert.equal(state.auditLog.length, 0);
});

test('live-assign branches: foreign takeover frees a candidate spot when none is free', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'A6').status = 'free';
  const first = liveAssign.assignSpot(state, 'A6');
  assert.ok(first);
  assert.equal(state.spots.some(spot => spot.status === 'free'), false);

  const alternative = liveAssign.handleForeignCarTakeover(state, 'A6');

  assert.ok(alternative);
  assert.equal(alternative.driverId, first.driverId);
  assert.equal(alternative.spotId, 'A1');
  assert.equal(alternative.originalSpotId, 'A6');
  assert.equal(alternative.isAlternative, true);
  assert.equal(spotById(state, 'A6').status, 'occupied_foreign');
  assert.equal(spotById(state, 'A1').status, 'assigned');
  assert.equal(driverById(state, first.driverId).assignedSpotId, 'A1');
  assert.equal(state.auditLog[0].type, 'ALTERNATIVE_ASSIGNED');
  assert.equal(state.metrics.foreignCarTakeovers, 1);
});

test('live-assign branches: foreign takeover with no alternative spot frees the driver', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'A6').status = 'free';
  const first = liveAssign.assignSpot(state, 'A6');
  assert.ok(first);

  for (const spot of state.spots) spot.status = 'occupied_foreign';

  const result = liveAssign.handleForeignCarTakeover(state, 'A6');

  assert.equal(result, null);
  assert.equal(spotById(state, 'A6').status, 'occupied_foreign');
  assert.equal(driverById(state, first.driverId).status, 'searching');
  assert.equal(driverById(state, first.driverId).assignedSpotId, undefined);
  assert.equal(state.activeAssignments['A6'], undefined);
  assert.equal(state.auditLog[0].type, 'NO_ALTERNATIVE_SPOT');
  assert.equal(state.auditLog[1].type, 'FOREIGN_CAR_ALERT');
  assert.equal(state.metrics.foreignCarTakeovers, 1);
});

test('live-assign branches: foreign takeover with a missing displaced driver only alerts', () => {
  const state = liveAssign.createAssignmentState();
  spotById(state, 'A8').status = 'assigned';
  state.activeAssignments['A8'] = {
    spotId: 'A8',
    driverId: 'ghost-driver',
    driverName: 'Ghost',
    history: ['ghost-driver'],
    status: 'pending_confirmation'
  };

  const result = liveAssign.handleForeignCarTakeover(state, 'A8');

  assert.equal(result, null);
  assert.equal(spotById(state, 'A8').status, 'occupied_foreign');
  assert.equal(state.activeAssignments['A8'], undefined);
  assert.equal(state.auditLog[0].type, 'FOREIGN_CAR_ALERT');
  assert.equal(state.metrics.foreignCarTakeovers, 1);
});

test('live-assign branches: metrics defaults and euclidean distance edges', () => {
  const state = liveAssign.createAssignmentState();
  const metrics = liveAssign.calculateMetrics(state);

  assert.equal(metrics.successRate, 100);
  assert.equal(metrics.averageSearchTimeSec, 32);
  assert.equal(metrics.totalAssignments, 0);
  assert.equal(metrics.freeSpotsCount, 0);
  assert.equal(metrics.assignedSpotsCount, 0);

  assert.equal(liveAssign.euclideanDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(liveAssign.euclideanDistance({ x: 7, y: 9 }, { x: 7, y: 9 }), 0);
});
