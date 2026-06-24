import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { InterviewEvent, UserProfile } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { Calendar, Clock, Video, VideoOff, Trash2, CalendarDays, ExternalLink, Play } from 'lucide-react';

interface InterviewCalendarProps {
  currentUser: UserProfile;
  onJoinCall: (meetingId: string) => void;
}

export default function InterviewCalendar({ currentUser, onJoinCall }: InterviewCalendarProps) {
  const [interviews, setInterviews] = useState<InterviewEvent[]>([]);

  useEffect(() => {
    const load = async () => {
      const list = await firebaseService.getInterviews();
      // Filter interviews related to user
      const filtered = list.filter(i => i.workerId === currentUser.id || i.employerId === currentUser.id);
      setInterviews(filtered);
    };
    load();
  }, [currentUser.id]);

  const handleDelete = async (id: string) => {
    if (confirm("Вы уверены, что хотите отменить это собеседование?")) {
      await firebaseService.deleteInterview(id);
      setInterviews(prev => prev.filter(i => i.id !== id));
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8" id="calendar-view">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white font-display">Календарь собеседований</h2>
        </div>
        <span className="text-xs text-slate-400">Всего запланировано: <span className="text-white font-bold">{interviews.length}</span></span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {interviews.map(meet => {
          const isEmployer = currentUser.role === 'employer';
          const targetLabel = isEmployer ? `Кандидат: ${meet.workerName}` : `Компания: ${meet.companyName}`;
          
          return (
            <motion.div
              key={meet.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4 hover:border-slate-700 transition-colors"
            >
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white font-display truncate max-w-xs">{meet.vacancyTitle}</h3>
                  <span className="text-slate-400 text-xs block font-semibold mt-1">{targetLabel}</span>
                </div>
                <button onClick={() => handleDelete(meet.id)} className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-900">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Time and Date cards */}
              <div className="grid grid-cols-2 gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800/60">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>{meet.date}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>{meet.time}</span>
                </div>
              </div>

              {meet.notes && (
                <p className="text-slate-400 text-xs italic leading-relaxed line-clamp-2">
                  Заметка: "{meet.notes}"
                </p>
              )}

              {/* Instant Call Launch triggers */}
              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                  Платформа: {meet.type === 'google_meet' ? 'Google Meet' : meet.type === 'zoom' ? 'Zoom' : 'JobSpace Video'}
                </span>

                {meet.type === 'internal' ? (
                  <button
                    onClick={() => onJoinCall(meet.vacancyId)} // mock matching call room based on vacancyId
                    className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-md shadow-indigo-600/15 transition-all bg-primary"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Войти в звонок</span>
                  </button>
                ) : (
                  <a
                    href={meet.meetUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-indigo-400 text-xs font-semibold rounded-lg flex items-center gap-1.5 border border-slate-700 transition-all"
                  >
                    <span>Открыть ссылку</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </motion.div>
          );
        })}

        {interviews.length === 0 && (
          <div className="col-span-full text-center py-12 bg-slate-950 border border-dashed border-slate-800 rounded-xl">
            <Calendar className="w-12 h-12 text-slate-700 mx-auto mb-2" />
            <h3 className="text-slate-300 font-medium text-xs">Предстоящих собеседований не запланировано</h3>
            <p className="text-slate-500 text-[11px] mt-1">Используйте встроенный чат, чтобы договориться о дате и времени встречи.</p>
          </div>
        )}
      </div>
    </div>
  );
}
