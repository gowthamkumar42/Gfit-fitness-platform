'use client';

import React, { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Dumbbell, Flame, CheckCircle, Clock, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface CalendarWorkoutLog {
  id: string;
  date: string | Date;
  workoutName: string;
  durationMinutes: number;
  muscleGroup: string;
  caloriesBurned?: number;
  notes?: string;
}

interface WorkoutCalendarProps {
  workoutLogs: CalendarWorkoutLog[];
  onSelectDateLog?: (date: Date) => void;
}

export default function WorkoutCalendar({ workoutLogs, onSelectDateLog }: WorkoutCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday start
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(today);
  };

  // Find logs for selected date
  const logsForSelectedDate = workoutLogs.filter((l) => isSameDay(new Date(l.date), selectedDate));

  // Count total workouts in current month view
  const monthLogsCount = workoutLogs.filter((l) => isSameMonth(new Date(l.date), currentMonth)).length;

  return (
    <div className="card bg-white border-zinc-200/90 shadow-md">
      {/* Calendar Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 rounded-2xl border border-indigo-200 text-indigo-600">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Workout Calendar
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {monthLogsCount} workouts logged in {format(currentMonth, 'MMMM yyyy')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={goToToday}
            className="px-3 py-1.5 rounded-xl border border-zinc-200 text-xs font-bold text-slate-700 hover:bg-[#fafafa] transition-all"
          >
            Today
          </button>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-zinc-200">
            <button
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-all"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold px-2 text-slate-800 min-w-[100px] text-center">
              {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-all"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-8">
          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="text-[11px] font-extrabold text-slate-400 uppercase py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((day, i) => {
              const dayLogs = workoutLogs.filter((l) => isSameDay(new Date(l.date), day));
              const hasLogs = dayLogs.length > 0;
              const isSelected = isSameDay(day, selectedDate);
              const isCurrentMonthDay = isSameMonth(day, currentMonth);

              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(day)}
                  className={`min-h-[64px] p-1.5 rounded-2xl border transition-all flex flex-col justify-between text-left relative overflow-hidden ${
                    !isCurrentMonthDay
                      ? 'bg-[#fafafa]/50 border-slate-100 text-slate-300 opacity-40'
                      : isSelected
                      ? 'bg-indigo-500 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                      : isToday(day)
                      ? 'bg-indigo-50/70 border-indigo-300 text-indigo-900 font-extrabold'
                      : hasLogs
                      ? 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800'
                      : 'bg-white border-zinc-200/80 text-slate-700 hover:bg-[#fafafa]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold ${
                        isSelected
                          ? 'text-white'
                          : isToday(day)
                          ? 'text-indigo-700 font-black'
                          : !isCurrentMonthDay
                          ? 'text-slate-300'
                          : hasLogs
                          ? 'text-slate-100'
                          : 'text-slate-700'
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    {hasLogs && !isSelected && (
                      <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                    )}
                  </div>

                  {hasLogs && (
                    <div className="mt-1">
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-1 truncate ${
                          isSelected
                            ? 'bg-indigo-600/90 text-white'
                            : 'bg-indigo-950 text-indigo-400 border border-indigo-800/80'
                        }`}
                      >
                        <Dumbbell className="w-2.5 h-2.5 flex-shrink-0" />
                        <span className="truncate">{dayLogs[0].muscleGroup || 'Workout'}</span>
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details Panel */}
        <div className="lg:col-span-4 bg-[#fafafa] border border-zinc-200/90 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3 mb-4">
              <div>
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                  Selected Date
                </p>
                <h3 className="text-base font-black text-slate-900">
                  {format(selectedDate, 'EEEE, MMM d, yyyy')}
                </h3>
              </div>
              {isToday(selectedDate) && (
                <span className="badge-emerald text-[10px] uppercase font-bold">Today</span>
              )}
            </div>

            {logsForSelectedDate.length === 0 ? (
              <div className="text-center py-8 px-2">
                <div className="w-12 h-12 bg-white rounded-full border border-zinc-200 flex items-center justify-center mx-auto mb-3 text-slate-400 shadow-xs">
                  <Clock className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-slate-700">No Workout Logged</p>
                <p className="text-xs text-slate-500 mt-1">
                  No fitness activity recorded for this specific date.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {logsForSelectedDate.map((log, idx) => (
                  <motion.div
                    key={log.id || idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-3.5 rounded-xl border border-zinc-200 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900">
                          {log.workoutName || 'Workout Session'}
                        </h4>
                        <span className="badge-emerald text-[10px] capitalize mt-1 inline-block">
                          {log.muscleGroup?.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">
                        {log.durationMinutes} min
                      </span>
                    </div>

                    {log.notes && (
                      <p className="text-xs text-slate-600 mt-2 bg-[#fafafa] p-2 rounded-lg border border-slate-100 italic">
                        "{log.notes}"
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-200">
            {onSelectDateLog && (
              <button
                onClick={() => onSelectDateLog(selectedDate)}
                className="btn-primary w-full py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                <Plus className="w-4 h-4" /> Log Workout for this Date
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
