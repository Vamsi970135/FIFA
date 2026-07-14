import React, { useState, useMemo } from 'react';
import {
  Leaf,
  Trees,
  Car,
  Train,
  Bus,
  TrendingUp,
  Info,
  Users,
  Sliders,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TransitLine } from '../types';

interface SustainabilityDashboardProps {
  transitLines: TransitLine[];
  onBoostCapacity?: (id: string) => void;
}

export default function SustainabilityDashboard({ transitLines, onBoostCapacity }: SustainabilityDashboardProps) {
  // Configurable Interactive Parameters
  const [tripDistance, setTripDistance] = useState<number>(15); // Average commute distance in miles (default 15 miles)
  const [carOccupancy, setCarOccupancy] = useState<number>(1.2); // Average people per private car (default 1.2)
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [boostedLineId, setBoostedLineId] = useState<string | null>(null);

  // Core Math Constants & Conversions
  const EMISSIONS_CAR_PASSENGER_MILE = 0.22; // kg CO2 per passenger-mile for SOV
  const EMISSIONS_RAIL_PASSENGER_MILE = 0.04; // kg CO2 per passenger-mile for train/subway
  const EMISSIONS_BUS_PASSENGER_MILE = 0.06; // kg CO2 per passenger-mile for bus/shuttle

  // Capacities based on transit type
  const getCapacityByLine = (line: TransitLine): number => {
    switch (line.type) {
      case 'train':
        return 850;
      case 'subway':
        return 600;
      case 'shuttle':
        return 100;
      case 'bus':
      default:
        return 75;
    }
  };

  // Perform dynamic sustainability calculations
  const sustainabilityStats = useMemo(() => {
    let totalRiders = 0;
    let totalPrivateCarEmissions = 0; // kg CO2 if they all drove
    let totalTransitEmissions = 0; // kg CO2 actual public transit emissions
    let totalCapacity = 0;

    const linesBreakdown = transitLines.map((line) => {
      const lineCapacity = getCapacityByLine(line);
      const activeRiders = Math.round(lineCapacity * (line.capacityPercentage / 100));
      totalRiders += activeRiders;
      totalCapacity += lineCapacity;

      // Calculate private vehicle emissions if these riders drove (accounting for vehicle occupancy)
      const co2IfDrove = activeRiders * tripDistance * (EMISSIONS_CAR_PASSENGER_MILE / carOccupancy);

      // Calculate public transit emissions
      const isRail = line.type === 'train' || line.type === 'subway';
      const factor = isRail ? EMISSIONS_RAIL_PASSENGER_MILE : EMISSIONS_BUS_PASSENGER_MILE;
      const co2Actual = activeRiders * tripDistance * factor;

      const co2Saved = Math.max(0, co2IfDrove - co2Actual);

      return {
        ...line,
        activeRiders,
        co2IfDrove,
        co2Actual,
        co2Saved,
        lineCapacity,
      };
    });

    totalPrivateCarEmissions = linesBreakdown.reduce((sum, item) => sum + item.co2IfDrove, 0);
    totalTransitEmissions = linesBreakdown.reduce((sum, item) => sum + item.co2Actual, 0);
    const co2SavedTotal = Math.max(0, totalPrivateCarEmissions - totalTransitEmissions);

    // Dynamic Equivalents
    const treesEquivalent = Math.round(co2SavedTotal / 0.15); // Avg tree absorbs ~0.15 kg CO2 per day
    const drivingAvoidedMiles = Math.round(co2SavedTotal / 0.40); // 0.40 kg CO2 per mile driven by standard car
    const gallonsGasolineSaved = Math.round(co2SavedTotal / 8.887); // 1 gallon gasoline = 8.887 kg CO2

    const avgLoadFactor = totalCapacity > 0 ? Math.round((totalRiders / totalCapacity) * 100) : 0;

    return {
      totalRiders,
      totalPrivateCarEmissions,
      totalTransitEmissions,
      co2SavedTotal,
      treesEquivalent,
      drivingAvoidedMiles,
      gallonsGasolineSaved,
      avgLoadFactor,
      linesBreakdown,
    };
  }, [transitLines, tripDistance, carOccupancy]);

  const handleSimulateBoost = (lineId: string) => {
    if (onBoostCapacity) {
      setBoostedLineId(lineId);
      onBoostCapacity(lineId);
      setTimeout(() => setBoostedLineId(null), 1500);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6" id="sustainability-dashboard">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-emerald-400">
            <Leaf className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-white font-display">
                Tournament Sustainability Dashboard
              </h3>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-emerald-500/20">
                Live CO₂ Offset
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Visualizing green transit travel impact vs private stadium parking
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-xs bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition self-start sm:self-center cursor-pointer"
        >
          <Info className="h-3.5 w-3.5 text-emerald-400" />
          <span>{showDetails ? 'Hide Factors' : 'View Impact Factors'}</span>
        </button>
      </div>

      {/* DYNAMIC FACTORS OVERVIEW PANEL */}
      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden bg-slate-950 border border-slate-850 rounded-xl"
          >
            <div className="p-4 space-y-3 font-sans text-xs text-slate-300 leading-relaxed">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
                <Sparkles className="h-4 w-4" />
                <span>Calculations & CO₂ Emission Standards</span>
              </div>
              <p>
                Calculations are derived from public transit load parameters in Vancouver, comparing current passenger-trips against single-occupancy equivalent private vehicles:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-[11px] font-mono">
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/60 space-y-1">
                  <span className="text-slate-400 block font-bold text-[10px] uppercase">Private Vehicles</span>
                  <span>Emission standard: <strong className="text-white">0.22 kg CO₂</strong> per passenger-mile</span>
                  <span className="block text-slate-500">Carpool factor adjusts private vehicle passenger load.</span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/60 space-y-1">
                  <span className="text-slate-400 block font-bold text-[10px] uppercase">Public Transit Network</span>
                  <span>Electric Rail standard: <strong className="text-white">0.04 kg CO₂</strong> per passenger-mile</span>
                  <span>Bus & Shuttle standard: <strong className="text-white">0.06 kg CO₂</strong> per passenger-mile</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN IMPACT GRID (SUMMARY CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL CARBON SAVED */}
        <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 text-emerald-500/10 group-hover:text-emerald-500/20 transition-colors">
            <Leaf className="h-12 w-12 stroke-[1.5]" />
          </div>
          <div className="space-y-1 z-10">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider block">Net Carbon Saved</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400 block tracking-tight">
              {sustainabilityStats.co2SavedTotal.toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-xs font-bold text-slate-300">kg CO₂</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Emissions avoided compared to private vehicle transit.
          </p>
        </div>

        {/* EQUIVALENT TREES */}
        <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 flex flex-col justify-between relative overflow-hidden group hover:border-teal-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 text-teal-500/10 group-hover:text-teal-500/20 transition-colors">
            <Trees className="h-12 w-12 stroke-[1.5]" />
          </div>
          <div className="space-y-1 z-10">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider block">Eco-Impact Equivalence</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-teal-400 block tracking-tight">
              {sustainabilityStats.treesEquivalent.toLocaleString()} <span className="text-xs font-bold text-slate-300">Trees</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            CO₂ absorption equivalent of planting trees for 1 day.
          </p>
        </div>

        {/* DRIVING AVOIDED */}
        <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 flex flex-col justify-between relative overflow-hidden group hover:border-sky-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 text-sky-500/10 group-hover:text-sky-500/20 transition-colors">
            <Car className="h-12 w-12 stroke-[1.5]" />
          </div>
          <div className="space-y-1 z-10">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider block">Driving Avoided</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-sky-400 block tracking-tight">
              {sustainabilityStats.drivingAvoidedMiles.toLocaleString()} <span className="text-xs font-bold text-slate-300">Miles</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Average driving mileage bypassed by active transit users.
          </p>
        </div>

        {/* COMMUTER SAVINGS */}
        <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 flex flex-col justify-between relative overflow-hidden group hover:border-purple-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 text-purple-500/10 group-hover:text-purple-500/20 transition-colors">
            <Users className="h-12 w-12 stroke-[1.5]" />
          </div>
          <div className="space-y-1 z-10">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider block">Active Transit Commuters</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-purple-400 block tracking-tight">
              {sustainabilityStats.totalRiders.toLocaleString()} <span className="text-xs font-bold text-slate-300">Fans</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Total active passengers out of private cars ({sustainabilityStats.avgLoadFactor}% network load).
          </p>
        </div>
      </div>

      {/* COMPARATIVE VISUAL BAR CHART CONTAINER */}
      <div className="bg-slate-950 border border-slate-850 rounded-xl p-4.5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-display">
            Carbon Footprint Comparison (Total CO₂ Generated)
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            Values scaled to total travel distance ({tripDistance} mi)
          </span>
        </div>

        {/* Comparative Progress Gauges */}
        <div className="space-y-4.5 pt-1">
          {/* Private Parking Emissions */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-rose-400 font-semibold flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5" />
                If All Commuters Traveled by Private Car
              </span>
              <span className="text-rose-400 font-bold">
                {sustainabilityStats.totalPrivateCarEmissions.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg CO₂
              </span>
            </div>
            <div className="w-full bg-slate-900 h-3.5 rounded-full overflow-hidden border border-slate-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.8 }}
                className="h-full bg-gradient-to-r from-rose-500/40 via-rose-500 to-rose-600 rounded-full"
              />
            </div>
          </div>

          {/* Public Transit Emissions */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <Train className="h-3.5 w-3.5 animate-pulse" />
                Actual Public Transit Emissions (Electric Rail & Bus)
              </span>
              <span className="text-emerald-400 font-bold">
                {sustainabilityStats.totalTransitEmissions.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg CO₂
              </span>
            </div>
            <div className="w-full bg-slate-900 h-3.5 rounded-full overflow-hidden border border-slate-800">
              {sustainabilityStats.totalPrivateCarEmissions > 0 ? (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${Math.max(4, (sustainabilityStats.totalTransitEmissions / sustainabilityStats.totalPrivateCarEmissions) * 100)}%`
                  }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 rounded-full"
                />
              ) : (
                <div className="h-full bg-slate-800 w-4 rounded-full" />
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Offset Percentage callout */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-3 text-[11px] text-slate-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span>
              Regional transit reduces total carbon emissions from tournament travel by{' '}
              <strong className="text-emerald-400 font-mono">
                {sustainabilityStats.totalPrivateCarEmissions > 0
                  ? Math.round(
                      ((sustainabilityStats.totalPrivateCarEmissions - sustainabilityStats.totalTransitEmissions) /
                        sustainabilityStats.totalPrivateCarEmissions) *
                        100
                    )
                  : 0}
                %
              </strong>!
            </span>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-0.5 tracking-wider uppercase font-mono hidden sm:inline-block">
            High Efficiency Offset
          </span>
        </div>
      </div>

      {/* DYNAMIC PARAMETER SLIDERS PANEL */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4.5 rounded-xl border border-slate-850">
        {/* SLIDER 1: AVERAGE COMMUTE DISTANCE */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-emerald-400" />
              Avg Commute Distance:
            </span>
            <span className="text-emerald-400 font-mono font-bold">
              {tripDistance} miles
            </span>
          </div>
          <input
            type="range"
            min="5"
            max="40"
            step="1"
            value={tripDistance}
            onChange={(e) => setTripDistance(parseInt(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>5 mi</span>
            <span>Local Plaza</span>
            <span>Metropolitan Transit Range</span>
            <span>40 mi</span>
          </div>
        </div>

        {/* SLIDER 2: VEHICLE CARPOOL OCCUPANCY FACTOR */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-teal-400" />
              Private Car Occupancy:
            </span>
            <span className="text-teal-400 font-mono font-bold">
              {carOccupancy.toFixed(1)} people / car
            </span>
          </div>
          <input
            type="range"
            min="1.0"
            max="3.0"
            step="0.1"
            value={carOccupancy}
            onChange={(e) => setCarOccupancy(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>1.0 (Solo SOV)</span>
            <span>Tournament Average</span>
            <span>3.0 (Ride Share)</span>
          </div>
        </div>
      </div>

      {/* INDIVIDUAL TRANSIT LINE SAVINGS BREAKDOWN */}
      <div className="space-y-3">
        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
          Sustainability Breakdown by Line
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {sustainabilityStats.linesBreakdown.map((line) => (
            <div
              key={line.id}
              className="bg-slate-950 p-3 rounded-xl border border-slate-850 hover:border-slate-800 transition flex flex-col justify-between space-y-2 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-500 uppercase">
                  {line.type}
                </span>
                <span className="text-[9px] font-mono text-slate-400 bg-slate-900 border border-slate-800 rounded px-1.5">
                  {line.capacityPercentage}% load
                </span>
              </div>

              <div>
                <h5 className="text-xs font-bold text-white truncate" title={line.name}>
                  {line.name.replace('Metrolink ', '').replace('Metro Transit ', '')}
                </h5>
                <span className="text-xs font-bold text-emerald-400 font-mono block mt-1">
                  +{line.co2Saved.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg CO₂ Saved
                </span>
              </div>

              <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-1">
                <span className="text-[9px] text-slate-400 font-mono block">
                  {line.activeRiders} Riders
                </span>
                
                {onBoostCapacity && (
                  <button
                    onClick={() => handleSimulateBoost(line.id)}
                    disabled={line.capacityPercentage >= 100 || boostedLineId === line.id}
                    className="text-[9px] font-bold text-teal-400 hover:text-white hover:bg-teal-500/20 bg-teal-500/10 border border-teal-500/20 rounded-md px-1.5 py-0.5 transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                    title="Simulate service boost to capture more commuters and increase CO2 savings!"
                  >
                    {boostedLineId === line.id ? 'Boosting...' : '+ Boost'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
