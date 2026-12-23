import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User, AppNotification } from '../types';
import { Bell, CheckCircle2, AlertCircle, Info, BellRing, X } from 'lucide-react';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface NotificationsPanelProps {
  user: User | null;
  onClose: () => void;
  onNavigate?: (page: string) => void;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ user, onClose, onNavigate }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const dialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: true,
    onClose,
    lockScroll: false,
  });

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    // Set up a real-time listener for notifications
    const q = query(
      collection(db, 'users', user.id, 'notifications'),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs: AppNotification[] = [];
      snapshot.forEach((docSnap) => {
         notifs.push({ id: docSnap.id, ...docSnap.data() } as AppNotification);
      });
      setNotifications(notifs);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching notifications", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const markAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.id, 'notifications', id), {
        isRead: true
      });
    } catch (err) {
      console.error("Error updating notification", err);
    }
  };
  
  const markAllAsRead = async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      const unread = notifications.filter(n => !n.isRead);
      if (unread.length === 0) return;
      
      unread.forEach(n => {
        const notifRef = doc(db, 'users', user.id, 'notifications', n.id);
        batch.update(notifRef, { isRead: true });
      });
      
      await batch.commit();
    } catch (err) {
      console.error("Error marking all as read", err);
    }
  };

  const getIcon = (type?: string, isRead?: boolean) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={20} className={isRead ? 'text-slate-400 dark:text-gray-400' : 'text-emerald-700 dark:text-emerald-400'} />;
      case 'alert':
        return (
          <div className="relative">
            <AlertCircle size={20} className={isRead ? 'text-slate-400 dark:text-gray-400' : 'text-rose-700 dark:text-rose-400 animate-pulse'} />
            {!isRead && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-500 animate-ping" />}
          </div>
        );
      case 'warning':
        return <AlertCircle size={20} className={isRead ? 'text-slate-400 dark:text-gray-400' : 'text-amber-700 dark:text-amber-400'} />;
      default:
        return <Info size={20} className={isRead ? 'text-slate-400 dark:text-gray-400' : 'text-violet-700 dark:text-purple-400'} />;
    }
  };

  const handleNotificationClick = (n: AppNotification) => {
    if (!n.isRead && user) {
       updateDoc(doc(db, 'users', user.id, 'notifications', n.id), { isRead: true }).catch(console.error);
    }
    if (n.opportunityId) {
       window.dispatchEvent(new CustomEvent('open_opportunity_from_notification', { detail: { opportunityId: n.opportunityId } }));
    }
    if (n.actionPage && onNavigate) {
       onNavigate(n.actionPage);
       onClose();
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby="notifications-panel-title"
      tabIndex={-1}
      className="absolute right-0 top-12 mt-2 w-80 max-h-[70vh] bg-white dark:bg-[#0A0A18]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 origin-top-right focus:outline-none text-slate-950 dark:text-white"
    >
      <div className="p-4 border-b border-slate-200 dark:border-white/5 flex justify-between items-center bg-slate-50 dark:bg-white/5">
         <div className="flex items-center gap-2">
            <BellRing size={16} className="text-violet-700 dark:text-purple-400" aria-hidden="true" />
            <h3 id="notifications-panel-title" className="font-bold text-sm text-slate-950 dark:text-white">Notifications</h3>
            {unreadCount > 0 && (
              <span className="bg-violet-700 dark:bg-purple-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
         </div>
         <div className="flex items-center gap-2">
           {unreadCount > 0 && (
             <button type="button" onClick={markAllAsRead} className="text-xs uppercase font-bold text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors">
               Mark all read
             </button>
           )}
           <button
             type="button"
             onClick={onClose}
             aria-label="Close notifications"
             className="text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-500"
           >
             <X size={16} />
           </button>
         </div>
      </div>
      
      <div className="flex-1 overflow-y-auto hide-scrollbar">
        {isLoading ? (
          <div className="flex justify-center p-8" role="status" aria-label="Loading notifications">
             <div className="w-5 h-5 rounded-full border-2 border-violet-700 dark:border-purple-500 border-t-transparent animate-spin"></div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-600 dark:text-gray-400 flex flex-col items-center gap-3">
             <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-2">
                <Bell size={24} className="opacity-60" aria-hidden="true" />
             </div>
             <p className="text-sm font-semibold text-slate-900 dark:text-gray-200">You're all caught up!</p>
             <p className="text-xs text-slate-600 dark:text-gray-400">We'll notify you when there's an update on your applications.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/5">
             {notifications.map(n => (
               <div 
                 key={n.id} 
                 role="button"
                 tabIndex={0}
                 onClick={() => handleNotificationClick(n)}
                 onKeyDown={(e) => {
                   if (e.key === 'Enter' || e.key === ' ') {
                     e.preventDefault();
                     handleNotificationClick(n);
                   }
                 }}
                 className={`p-4 transition-colors cursor-pointer flex gap-3 hover:bg-slate-50 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-600 dark:focus-visible:ring-purple-500 ${!n.isRead ? 'bg-violet-50/70 dark:bg-purple-900/10' : ''}`}
               >
                  <div className="shrink-0 mt-0.5">
                     {getIcon(n.type, n.isRead)}
                  </div>
                  <div className="flex-1 min-w-0">
                     <h4 className={`text-sm mb-1 ${!n.isRead ? 'font-bold text-slate-950 dark:text-white' : 'font-medium text-slate-700 dark:text-gray-300'}`}>
                        {n.title}
                     </h4>
                     <p className={`text-xs mb-2 ${!n.isRead ? 'text-slate-700 dark:text-gray-300' : 'text-slate-600 dark:text-gray-400'}`}>
                        {n.message}
                     </p>
                     {n.cutoffDate && (
                       <div className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-black uppercase tracking-wider bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 border dark:border-rose-500/30">
                         Cutoff: {new Date(n.cutoffDate).toLocaleString('en-ZA', { dateStyle: 'short', timeStyle: 'short' })}
                       </div>
                     )}
                     <p className="text-xs text-slate-500 dark:text-gray-400 font-medium">
                        {new Date(n.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}
                     </p>
                  </div>
                  {!n.isRead && (
                    <button 
                      type="button"
                      onClick={(e) => markAsRead(n.id, e)}
                      aria-label={`Mark "${n.title}" as read`}
                      className="shrink-0 w-2 h-2 rounded-full bg-violet-700 dark:bg-purple-500 self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400"
                      title="Mark as read"
                    />
                  )}
               </div>
             ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPanel;
