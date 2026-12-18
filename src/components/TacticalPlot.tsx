import React, { useMemo } from 'react';
import {
  geoGraticule10,
  geoInterpolate,
  geoNaturalEarth1,
  geoPath,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import land110m from 'world-atlas/land-110m.json';
import { SCENARIOS } from '../data/scenarios';
import { computeLiveGmdPk, TOTAL_SIM_SEC } from '../engine/simReducer';
import { MapStation, SimState } from '../types/sim';

interface TacticalPlotProps {
  state: SimState;
}

const VIEW_W = 680;
const VIEW_H = 380;

const LAND_TOPOLOGY = land110m as unknown as Topology<{ land: GeometryCollection }>;
const LAND_GEO = feature(LAND_TOPOLOGY, LAND_TOPOLOGY.objects.land);
const GRATICULE_GEO = geoGraticule10();

function buildGreatCircleLine(
  from: [number, number],
  to: [number, number],
  steps = 64
): GeoJSON.Feature<GeoJSON.LineString> {
  const interp = geoInterpolate(from, to);
  const coordinates: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    coordinates.push(interp(i / steps));
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates,
    },
  };
}

function generateDecoyOffsets(count: number): { dx: number; dy: number; label: string }[] {
  const offsets: { dx: number; dy: number; label: string }[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + 0.4;
    const radius = i % 2 === 0 ? 15 : 22;
    offsets.push({
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius * 0.78,
      label: `D${i + 1}`,
    });
  }
  return offsets;
}

export const TacticalPlot: React.FC<TacticalPlotProps> = ({ state }) => {
  const scenario = SCENARIOS[state.scenarioId];
  const { mapView } = scenario;
  const startTotalSec = scenario.startSimSec ?? TOTAL_SIM_SEC;

  const progress = Math.max(
    0,
    Math.min(1, (startTotalSec - state.simRemainingSec) / startTotalSec)
  );

  // Dynamically project the active scenario's theater using d3-geo
  const mapData = useMemo(() => {
    const boundsFeature: GeoJSON.Feature<GeoJSON.MultiPoint> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'MultiPoint',
        coordinates: mapView.fitBounds,
      },
    };

    const projection = geoNaturalEarth1()
      .rotate(mapView.rotate)
      .fitExtent(
        [
          [20, 20],
          [VIEW_W - 20, VIEW_H - 20],
        ],
        boundsFeature
      );

    const pathGen = geoPath(projection);
    const landPath = pathGen(LAND_GEO) ?? '';
    const graticulePath = pathGen(GRATICULE_GEO) ?? '';

    const proj = (coords: [number, number]): [number, number] => {
      const p = projection(coords);
      return p ? [p[0], p[1]] : [0, 0];
    };

    const projectedStations = mapView.stations.map((st: MapStation) => ({
      ...st,
      px: proj(st.coords),
    }));

    return {
      projection,
      pathGen,
      landPath,
      graticulePath,
      projectedStations,
      targetPx: proj(mapView.target),
      offshorePx: mapView.offshoreTarget ? proj(mapView.offshoreTarget) : null,
      interceptorPx: mapView.interceptorSite ? proj(mapView.interceptorSite) : null,
    };
  }, [mapView]);

  const sbirsFlagged =
    state.feeds.find((f) => f.id === 'sbirs-ir')?.trustState === 'COMPROMISED';

  const useOffshore = Boolean(
    mapView.offshoreTarget && state.offshoreImpactConfirmed
  );
  const targetCoords: [number, number] = useOffshore
    ? (mapView.offshoreTarget as [number, number])
    : mapView.target;
  const targetPx: [number, number] =
    useOffshore && mapData.offshorePx ? mapData.offshorePx : mapData.targetPx;

  // Great-circle missile trajectory & live position
  const trajectoryData = useMemo(() => {
    const startCoords = mapView.origin;
    const lineFeature = buildGreatCircleLine(startCoords, targetCoords, 72);
    const arcPath = mapData.pathGen(lineFeature) ?? '';
    const interp = geoInterpolate(startCoords, targetCoords);
    const startPx = mapData.projection(startCoords) ?? [0, 0];
    const nextPx = mapData.projection(interp(0.06)) ?? [startPx[0] + 10, startPx[1]];

    const angle = Math.atan2(nextPx[1] - startPx[1], nextPx[0] - startPx[0]);
    const revAngle = angle + Math.PI;
    const coneLen = 54;
    const spread = (scenario.originConeAngle * Math.PI) / 180;
    const coneP1: [number, number] = [
      startPx[0] + Math.cos(revAngle - spread) * coneLen,
      startPx[1] + Math.sin(revAngle - spread) * coneLen,
    ];
    const coneP2: [number, number] = [
      startPx[0] + Math.cos(revAngle + spread) * coneLen,
      startPx[1] + Math.sin(revAngle + spread) * coneLen,
    ];

    return { arcPath, interp, startPx, coneP1, coneP2 };
  }, [mapData, mapView.origin, scenario.originConeAngle, targetCoords]);

  const currentLonLat = trajectoryData.interp(progress);
  const currentPx = mapData.projection(currentLonLat) ?? trajectoryData.startPx;

  // Nested uncertainty ellipses tighten with both countdown progress AND completed verification tasks
  const intelFactor = Math.min(0.45, state.completedTaskIds.length * 0.11);
  const outerTighten = Math.min(0.82, progress * 0.55 + intelFactor);
  const ellipseRx = Math.max(10, 54 * (1 - outerTighten));
  const ellipseRy = Math.max(6, 30 * (1 - outerTighten));
  const innerRx = Math.max(5, ellipseRx * 0.48);
  const innerRy = Math.max(3, ellipseRy * 0.48);

  // Primary theater sensor for subtle expanding radar pulse
  const primarySensor =
    mapData.projectedStations.find((s) => s.kind === 'sea') ??
    mapData.projectedStations.find((s) => s.kind === 'radar') ??
    mapData.projectedStations[0];

  const decoysActive =
    scenario.decoySplitAtSimSec !== undefined &&
    state.simRemainingSec <= scenario.decoySplitAtSimSec;
  const decoyOffsets = useMemo(
    () => generateDecoyOffsets(mapView.decoyCount ?? 3),
    [mapView.decoyCount]
  );

  const estAltKm =
    !scenario.isPhysicalObject && sbirsFlagged
      ? 0
      : Math.round(
          Math.sin(progress * Math.PI) *
            (scenario.id === 'falling-star' ? 680 : 1240)
        );
  const estVelKms =
    scenario.id === 'falling-star'
      ? (6.1 - progress * 0.9).toFixed(1)
      : (6.9 + Math.sin(progress * Math.PI) * 0.3).toFixed(1);

  const livePk = computeLiveGmdPk(state);
  const gmdWindowOpen = state.phase === 3;
  const gmdWindowClosed = state.simRemainingSec <= 300;

  // Interceptor great-circle flyout
  const interceptorSiteCoords = mapView.interceptorSite;
  const gmdInFlight = state.gmdStatus === 'IN_FLIGHT' && state.gmdFiredAtSimSec !== null;
  const gmdElapsed =
    gmdInFlight && state.gmdFiredAtSimSec !== null
      ? Math.max(0, Math.min(1, (state.gmdFiredAtSimSec - state.simRemainingSec) / 115))
      : state.gmdStatus === 'HIT' || state.gmdStatus === 'MISS'
      ? 1
      : 0;

  const interceptLonLat = trajectoryData.interp(Math.min(0.86, progress + 0.08));
  const interceptPx = mapData.projection(interceptLonLat) ?? targetPx;
  const gmdArcPath = interceptorSiteCoords
    ? mapData.pathGen(buildGreatCircleLine(interceptorSiteCoords, interceptLonLat, 32)) ?? ''
    : '';
  const gmdPosPx =
    interceptorSiteCoords && mapData.interceptorPx
      ? mapData.projection(geoInterpolate(interceptorSiteCoords, interceptLonLat)(gmdElapsed)) ??
        mapData.interceptorPx
      : null;

  const trackTag = sbirsFlagged
    ? 'SPOOF?'
    : decoysActive && state.decoyDiscriminated
    ? mapView.trackLabel ?? 'RV-1'
    : mapView.trackLabel ?? 'NP-01';

  const formatCoord = (val: number, pos: string, neg: string) =>
    `${Math.abs(val).toFixed(2)}°${val >= 0 ? pos : neg}`;
  const trackLatLon = `${formatCoord(currentLonLat[1], 'N', 'S')} / ${formatCoord(currentLonLat[0], 'E', 'W')}`;
  const dLon = targetCoords[0] - currentLonLat[0];
  const dLat = targetCoords[1] - currentLonLat[1];
  const bearingDeg = ((Math.atan2(dLon, dLat) * 180) / Math.PI + 360) % 360;

  return (
    <div className="bunker-panel c2-frame relative flex-1 min-h-[260px] bg-[#07090B] border border-[#1E2936] overflow-hidden flex flex-col">
      {/* Subtle header bar */}
      <div className="shrink-0 px-3 py-1.5 border-b border-[#1E2936] bg-[#0A0E13] flex items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 bg-cyan-400 shrink-0" />
          <span className="font-bold tracking-[0.16em] text-slate-200 uppercase truncate">
            // 02 CORRELATED PLOT — {mapView.title.split(' // ')[0]}
          </span>
        </div>
        <span
          className={`uppercase tracking-[0.14em] font-bold shrink-0 ${
            sbirsFlagged
              ? 'text-red-400'
              : decoysActive && !state.decoyDiscriminated
              ? 'text-amber-300'
              : 'text-cyan-300'
          }`}
        >
          {sbirsFlagged
            ? 'SPOOF-SUSPECT'
            : decoysActive && !state.decoyDiscriminated
            ? `CONTESTED [${(mapView.decoyCount ?? 3) + 1} SIG]`
            : decoysActive && state.decoyDiscriminated
            ? `LOCKED [${trackTag}]`
            : 'NOMINAL TRACK'}
        </span>
      </div>

      {/* SVG Plot Canvas */}
      <div className="relative flex-1 min-h-0 w-full">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={mapView.title}
        >
          <defs>
            <filter id="glowCrimson" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowCyan" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowAmber" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="oceanVignette" cx="50%" cy="50%" r="70%">
              <stop offset="45%" stopColor="#080A0C" stopOpacity="0" />
              <stop offset="100%" stopColor="#020305" stopOpacity="0.72" />
            </radialGradient>
            <radialGradient id="impactGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width={VIEW_W} height={VIEW_H} fill="#080A0C" />

          {/* Graticule */}
          <path
            d={mapData.graticulePath}
            fill="none"
            stroke="#16202C"
            strokeWidth="0.7"
            strokeDasharray="2 3"
          />

          {/* Offline Natural Earth 110m landmasses */}
          <path
            d={mapData.landPath}
            fill="var(--c2-land, #131A23)"
            stroke="var(--c2-coast, #2A394A)"
            strokeWidth="1"
          />

          {/* Subtle degree tick marks along viewport border */}
          <g stroke="#243244" strokeWidth="1" opacity="0.7" pointerEvents="none">
            {[60, 120, 180, 240, 300, 360, 420, 480, 540, 600].map((tx) => (
              <g key={`tx-${tx}`}>
                <line x1={tx} y1={0} x2={tx} y2={6} />
                <line x1={tx} y1={VIEW_H - 6} x2={tx} y2={VIEW_H} />
              </g>
            ))}
            {[50, 100, 150, 200, 250, 300, 350].map((ty) => (
              <g key={`ty-${ty}`}>
                <line x1={0} y1={ty} x2={6} y2={ty} />
                <line x1={VIEW_W - 6} y1={ty} x2={VIEW_W} y2={ty} />
              </g>
            ))}
          </g>

          {/* Subtle expanding range-ring pulse around primary theater sensor */}
          {primarySensor && (
            <g pointerEvents="none">
              <circle
                cx={primarySensor.px[0]}
                cy={primarySensor.px[1]}
                r="46"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="0.9"
                className="animate-radar-pulse"
                style={{ animationPlayState: state.isPaused ? 'paused' : 'running' }}
              />
              <circle
                cx={primarySensor.px[0]}
                cy={primarySensor.px[1]}
                r="46"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="0.7"
                className="animate-radar-pulse"
                style={{
                  animationDelay: '1.8s',
                  animationPlayState: state.isPaused ? 'paused' : 'running',
                }}
              />
            </g>
          )}

          {/* Interceptor engagement ring */}
          {mapData.interceptorPx && (
            <circle
              cx={mapData.interceptorPx[0]}
              cy={mapData.interceptorPx[1]}
              r={mapView.interceptorRingRadius ?? 96}
              fill={gmdWindowOpen ? 'url(#radarSweep)' : 'none'}
              stroke={
                gmdWindowOpen
                  ? '#22D3EE'
                  : gmdWindowClosed
                  ? '#334155'
                  : '#1E3A5F'
              }
              strokeWidth={gmdWindowOpen ? 1.4 : 0.9}
              strokeDasharray="6 4"
              opacity={gmdWindowClosed ? 0.35 : 0.85}
            />
          )}

          {/* Theater Stations with minimal leader lines */}
          {mapData.projectedStations.map((st) => {
            const [x, y] = st.px;
            const [ox, oy] = st.labelOffset ?? [8, 4];
            const anchor = st.textAnchor ?? 'start';
            const leaderX = x + ox * 0.65;
            const leaderY = y + oy * 0.65;

            if (st.kind === 'interceptor') {
              return (
                <g key={st.id} filter={gmdWindowOpen ? 'url(#glowCyan)' : undefined}>
                  <line
                    x1={x}
                    y1={y}
                    x2={leaderX}
                    y2={leaderY}
                    stroke={gmdWindowOpen ? '#22D3EE' : '#475569'}
                    strokeWidth="0.6"
                    opacity="0.55"
                  />
                  <rect
                    x={x - 4.5}
                    y={y - 4.5}
                    width="9"
                    height="9"
                    transform={`rotate(45 ${x} ${y})`}
                    fill="#0B121B"
                    stroke={gmdWindowOpen ? '#22D3EE' : '#64748B'}
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="1.8"
                    fill={gmdWindowOpen ? '#22D3EE' : '#64748B'}
                  />
                  <text
                    x={x + ox}
                    y={y + oy}
                    textAnchor={anchor}
                    fill={gmdWindowOpen ? '#22D3EE' : '#94A3B8'}
                    fontSize="7.5"
                    fontFamily="monospace"
                    fontWeight="600"
                    letterSpacing="0.5"
                  >
                    {st.label}
                  </text>
                </g>
              );
            }

            if (st.kind === 'radar') {
              return (
                <g key={st.id}>
                  <polygon
                    points={`${x},${y - 5.5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}
                    fill="#0B1520"
                    stroke="#22D3EE"
                    strokeWidth="1.1"
                    opacity="0.92"
                  />
                  <circle cx={x} cy={y + 1} r="1.4" fill="#22D3EE" />
                  <text
                    x={x + ox}
                    y={y + oy}
                    textAnchor={anchor}
                    fill="#67E8F9"
                    fontSize="7.5"
                    fontFamily="monospace"
                    opacity="0.88"
                  >
                    {st.label}
                  </text>
                </g>
              );
            }

            if (st.kind === 'sea') {
              return (
                <g key={st.id}>
                  <circle
                    cx={x}
                    cy={y}
                    r="10"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="0.9"
                    strokeDasharray="2 2"
                    opacity="0.5"
                  />
                  {/* Stylized naval platform / vessel diamond hull */}
                  <polygon
                    points={`${x - 6},${y} ${x},${y - 3.8} ${x + 6},${y} ${x},${y + 3.8}`}
                    fill="#0E2430"
                    stroke="#22D3EE"
                    strokeWidth="1.1"
                  />
                  <circle cx={x} cy={y} r="1.5" fill="#67E8F9" />
                  <text
                    x={x + ox}
                    y={y + oy}
                    textAnchor={anchor}
                    fill="#67E8F9"
                    fontSize="7.5"
                    fontFamily="monospace"
                    opacity="0.92"
                  >
                    {st.label}
                  </text>
                </g>
              );
            }

            // Target station — concentric reticle with crosshair ticks
            return (
              <g key={st.id}>
                <circle cx={x} cy={y} r="3.2" fill="#F1F5F9" />
                <circle
                  cx={x}
                  cy={y}
                  r="8"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="1.1"
                  opacity="0.85"
                />
                <line x1={x - 11} y1={y} x2={x - 5} y2={y} stroke="#EF4444" strokeWidth="0.9" />
                <line x1={x + 5} y1={y} x2={x + 11} y2={y} stroke="#EF4444" strokeWidth="0.9" />
                <line x1={x} y1={y - 11} x2={x} y2={y - 5} stroke="#EF4444" strokeWidth="0.9" />
                <line x1={x} y1={y + 5} x2={x} y2={y + 11} stroke="#EF4444" strokeWidth="0.9" />
                <text
                  x={x + ox}
                  y={y + oy}
                  textAnchor={anchor}
                  fill="#F1F5F9"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {st.label}
                </text>
              </g>
            );
          })}

          {/* Launch Origin Cone */}
          <polygon
            points={`${trajectoryData.startPx[0]},${trajectoryData.startPx[1]} ${trajectoryData.coneP1[0]},${trajectoryData.coneP1[1]} ${trajectoryData.coneP2[0]},${trajectoryData.coneP2[1]}`}
            fill={sbirsFlagged ? '#64748B' : '#F59E0B'}
            fillOpacity={sbirsFlagged ? '0.08' : '0.16'}
            stroke={sbirsFlagged ? '#64748B' : '#F59E0B'}
            strokeOpacity={sbirsFlagged ? '0.28' : '0.55'}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text
            x={trajectoryData.startPx[0]}
            y={trajectoryData.startPx[1] + 18}
            textAnchor="middle"
            fill={sbirsFlagged ? '#64748B' : '#F59E0B'}
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="0.5"
          >
            {scenario.originLabel}
          </text>

          {/* Nested Uncertainty Ellipses (outer contested + inner probable core) */}
          <g filter={useOffshore ? 'url(#glowCyan)' : sbirsFlagged ? undefined : 'url(#glowCrimson)'}>
            <ellipse
              cx={targetPx[0]}
              cy={targetPx[1]}
              rx={ellipseRx}
              ry={ellipseRy}
              fill={useOffshore ? 'none' : 'url(#impactGlow)'}
              stroke={
                useOffshore
                  ? '#22D3EE'
                  : sbirsFlagged
                  ? '#64748B'
                  : '#F59E0B'
              }
              strokeWidth="1"
              strokeDasharray="4 3"
              opacity={sbirsFlagged ? 0.25 : 0.7}
            />
            <ellipse
              cx={targetPx[0]}
              cy={targetPx[1]}
              rx={innerRx}
              ry={innerRy}
              fill={useOffshore ? 'rgba(34,211,238,0.12)' : 'rgba(239,68,68,0.18)'}
              stroke={
                useOffshore
                  ? '#22D3EE'
                  : sbirsFlagged
                  ? '#64748B'
                  : '#EF4444'
              }
              strokeWidth="1.3"
              opacity={sbirsFlagged ? 0.35 : 0.95}
            />
          </g>

          {useOffshore && mapData.offshorePx && mapView.offshoreLabel && (
            <text
              x={mapData.offshorePx[0] - 4}
              y={mapData.offshorePx[1] + 20}
              textAnchor="end"
              fill="#22D3EE"
              fontSize="7.5"
              fontFamily="monospace"
            >
              {mapView.offshoreLabel}
            </text>
          )}

          {/* Great-Circle Trajectory Arc */}
          <g
            className={sbirsFlagged ? 'animate-flicker-ghost' : ''}
            style={sbirsFlagged ? { animationPlayState: state.isPaused ? 'paused' : 'running' } : undefined}
          >
            <path
              d={trajectoryData.arcPath}
              fill="none"
              className={!sbirsFlagged ? 'animate-dash-flow' : undefined}
              style={!sbirsFlagged ? { animationPlayState: state.isPaused ? 'paused' : 'running' } : undefined}
              filter={useOffshore ? 'url(#glowCyan)' : sbirsFlagged ? undefined : 'url(#glowCrimson)'}
              stroke={
                sbirsFlagged
                  ? '#64748B'
                  : useOffshore
                  ? '#22D3EE'
                  : '#EF4444'
              }
              strokeWidth={sbirsFlagged ? 1.5 : 2}
              strokeDasharray={sbirsFlagged ? '4 6' : '6 4'}
              opacity={sbirsFlagged ? 0.5 : 0.92}
            />

            <circle
              cx={currentPx[0]}
              cy={currentPx[1]}
              r={sbirsFlagged ? 4 : 4.8}
              fill={
                sbirsFlagged
                  ? '#64748B'
                  : state.gmdStatus === 'HIT'
                  ? '#22D3EE'
                  : useOffshore
                  ? '#F59E0B'
                  : '#EF4444'
              }
              stroke="#080A0C"
              strokeWidth="1.5"
            />
            {!sbirsFlagged && state.gmdStatus !== 'HIT' && (
              <circle
                cx={currentPx[0]}
                cy={currentPx[1]}
                r="10.5"
                fill="none"
                stroke="#EF4444"
                strokeWidth="1"
                opacity="0.7"
              />
            )}
            <text
              x={currentPx[0] + 10}
              y={currentPx[1] - 8}
              fill={sbirsFlagged ? '#94A3B8' : '#FCA5A5'}
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="700"
            >
              {trackTag}
            </text>

            {/* Decoy / chaff cloud markers */}
            {decoysActive &&
              decoyOffsets.map((d) => {
                const dx = currentPx[0] + d.dx;
                const dy = currentPx[1] + d.dy;
                const discriminated = state.decoyDiscriminated;
                return (
                  <g key={d.label} opacity={discriminated ? 0.3 : 0.95}>
                    <circle
                      cx={dx}
                      cy={dy}
                      r={discriminated ? 2.2 : 3.5}
                      fill={discriminated ? '#64748B' : '#F59E0B'}
                    />
                    <text
                      x={dx + 5}
                      y={dy + 3}
                      fill={discriminated ? '#64748B' : '#FCD34D'}
                      fontSize="6.5"
                      fontFamily="monospace"
                    >
                      {discriminated ? mapView.decoyTag ?? 'DECOY' : d.label}
                    </text>
                  </g>
                );
              })}
          </g>

          {/* Interceptor Great-Circle Flyout */}
          {gmdArcPath && (gmdInFlight || state.gmdStatus === 'HIT' || state.gmdStatus === 'MISS') && (
            <g filter="url(#glowCyan)">
              <path
                d={gmdArcPath}
                fill="none"
                className="animate-dash-flow"
                style={{ animationPlayState: state.isPaused ? 'paused' : 'running' }}
                stroke="#22D3EE"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
              {gmdInFlight && gmdPosPx && (
                <circle
                  cx={gmdPosPx[0]}
                  cy={gmdPosPx[1]}
                  r="4"
                  fill="#22D3EE"
                  stroke="#080A0C"
                  strokeWidth="1"
                />
              )}
              {state.gmdStatus === 'HIT' && (
                <g>
                  <circle
                    cx={interceptPx[0]}
                    cy={interceptPx[1]}
                    r="14"
                    fill="#22D3EE"
                    fillOpacity="0.24"
                    stroke="#22D3EE"
                    strokeWidth="1.6"
                  />
                  <text
                    x={interceptPx[0]}
                    y={interceptPx[1] - 18}
                    textAnchor="middle"
                    fill="#22D3EE"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    INTERCEPT KILL
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Ocean radial vignette */}
          <rect width={VIEW_W} height={VIEW_H} fill="url(#oceanVignette)" pointerEvents="none" />
        </svg>

        {/* Corner HUD overlays */}
        <div className="pointer-events-none absolute top-2 left-2 bg-[#0B0F14]/85 border border-[#1F2937] px-2 py-1 font-mono text-[10px] space-y-0.5 tabular-nums">
          <div className="text-slate-400">
            ALT: <span className="text-slate-100">{estAltKm} km</span>
          </div>
          <div className="text-slate-400">
            VEL: <span className="text-slate-100">{estVelKms} km/s</span>
          </div>
        </div>

        <div className="pointer-events-none absolute top-2 right-2 bg-[#0B0F14]/85 border border-[#1F2937] px-2 py-1 font-mono text-[10px] text-right space-y-0.5 tabular-nums">
          <div className="text-slate-400">
            GMD Pk:{' '}
            <span
              className={
                livePk >= 75
                  ? 'text-cyan-300 font-bold'
                  : livePk > 0
                  ? 'text-amber-300 font-bold'
                  : 'text-slate-500'
              }
            >
              {scenario.isRealWarhead ? `${livePk}%` : 'N/A'}
            </span>
          </div>
          <div className="text-slate-400">
            STATUS:{' '}
            <span
              className={
                state.gmdStatus === 'READY'
                  ? 'text-cyan-300'
                  : state.gmdStatus === 'HIT'
                  ? 'text-cyan-300 font-bold'
                  : state.gmdStatus === 'WINDOW_CLOSED' || state.gmdStatus === 'MISS'
                  ? 'text-red-400'
                  : 'text-slate-400'
              }
            >
              {state.gmdStatus.replace('_', ' ')}
            </span>
          </div>
        </div>

        {sbirsFlagged && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-1 border border-red-500/70 bg-red-950/85 font-mono text-[10px] font-bold tracking-widest text-red-200 uppercase">
            SPOOF-SUSPECT — TRACK FLAGGED COMPROMISED
          </div>
        )}

        {/* Compact military legend block */}
        <div className="pointer-events-none hidden sm:flex absolute bottom-2 left-2 bg-[#080B0F]/85 border border-[#1E2936] px-2 py-1 font-mono text-[8.5px] uppercase tracking-wider text-slate-400 items-center gap-2.5">
          <span className="flex items-center gap-1"><span className="w-2 h-2 border border-red-500 inline-block" />TGT</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 border border-cyan-400 rotate-45 inline-block" />INTCP</span>
          <span className="flex items-center gap-1"><span className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-cyan-400 inline-block" />RDR</span>
          <span className="flex items-center gap-1"><span className="w-2 h-1.5 border border-cyan-300 inline-block" />SEA</span>
        </div>
      </div>

      {/* Slim telemetry border strip */}
      <div className="shrink-0 px-3 py-1 border-t border-[#1E2936] bg-[#0A0E13] flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] tabular-nums uppercase tracking-wider text-slate-400">
        <span>TRK <strong className="text-slate-200">{trackTag}</strong>: {trackLatLon}</span>
        <span>BRG <strong className="text-slate-200">{String(Math.round(bearingDeg)).padStart(3, '0')}°</strong></span>
        <span>ALT <strong className="text-slate-200">{estAltKm} km</strong></span>
        <span>VEL <strong className="text-slate-200">{estVelKms} km/s</strong></span>
      </div>
    </div>
  );
};
