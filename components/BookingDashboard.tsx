import React, { useState, useEffect, useCallback } from 'react';
import { collection, onSnapshot, addDoc, query, where, deleteDoc, doc } from 'firebase/firestore';
import { onAuthStateChanged, signInAnonymously, signInWithCustomToken } from "firebase/auth";
import { getFirebaseServices, initialAuthToken, bookingsCollectionPath, isDemoMode, type FirebaseServices } from '../services/firebaseService';
import { callGemini } from '../services/geminiService';
import { Booking, User, NewBooking, FieldType } from '../types';
import GeminiModal from './GeminiModal';
import BookingModal from './BookingModal';
import BookingDetailsModal from './BookingDetailsModal';
import DayViewCalendar from './DayViewCalendar';
import ConfirmationModal from './ConfirmationModal';
import { CalendarIcon, LogoutIcon, SparklesIcon } from './icons';

interface BookingDashboardProps {
  user: User;
  onLogout: () => void;
}

const sampleBookings: Booking[] = [
    {
        id: 'demo-1',
        date: new Date().toISOString().split('T')[0],
        start_time: '10:00',
        end_time: '11:00',
        field_type: FieldType.LargeQuarter,
        field_index: 0,
        user_name: 'Demo Korisnik',
        contact: '012345',
        price: 25.00,
    },
    {
        id: 'demo-2',
        date: new Date().toISOString().split('T')[0],
        start_time: '12:00',
        end_time: '14:00',
        field_type: FieldType.Small,
        field_index: 0,
        user_name: 'Test Tim',
        contact: '543210',
        price: 88.00,
    }
];


const BookingDashboard: React.FC<BookingDashboardProps> = ({ user, onLogout }) => {
  const [firebase, setFirebase] = useState<FirebaseServices | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [geminiModal, setGeminiModal] = useState({ isOpen: false, content: '', isLoading: false });
  const [bookingModal, setBookingModal] = useState<{ isOpen: boolean; initialData: { date: string, startTime: string } | null }>({ isOpen: false, initialData: null });
  const [detailsModal, setDetailsModal] = useState<{ isOpen: boolean; booking: Booking | null }>({ isOpen: false, booking: null });
  const [confirmationModal, setConfirmationModal] = useState<{ isOpen: boolean; onConfirm: () => void }>({ isOpen: false, onConfirm: () => {} });
  const [suggestedSlots, setSuggestedSlots] = useState<string[]>([]);
  const [isFindingSlots, setIsFindingSlots] = useState(false);

  useEffect(() => {
    getFirebaseServices()
      .then(svcs => {
        setFirebase(svcs);
        if (isDemoMode) {
          setIsDemo(true);
        }
      })
      .catch(err => {
        console.error("Initialization failed:", err);
        setFirebase(null);
        setIsDemo(true);
      })
      .finally(() => {
        setIsInitializing(false);
      });
  }, []);
  
  const signIn = useCallback(async () => {
    if (!firebase) return;
    const { auth } = firebase;

    if (!auth.currentUser) {
      try {
        if (initialAuthToken) {
          await signInWithCustomToken(auth, initialAuthToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { 
        console.error("Error signing in:", error); 
      }
    } else {
      setIsAuthReady(true);
    }
  }, [firebase]);

  useEffect(() => {
    if (isInitializing || isDemo) return;
    if (!firebase) return;
    const { auth } = firebase;
    const unsub = onAuthStateChanged(auth, user => setIsAuthReady(!!user));
    signIn();
    return () => unsub();
  }, [signIn, firebase, isInitializing, isDemo]);

  useEffect(() => {
    if (isInitializing) return;

    setIsLoading(true);
    if (isDemo) {
        const demoDataForDate = sampleBookings.filter(b => b.date === date);
        setTimeout(() => { // Simulate network delay
          setBookings(demoDataForDate);
          setIsLoading(false);
          setIsAuthReady(true);
        }, 300);
        return;
    }

    if (!isAuthReady || !date || !firebase) {
        if(firebase) setIsLoading(false);
        return;
    };
    const { db } = firebase;
    const q = query(collection(db, bookingsCollectionPath), where("date", "==", date));
    const unsub = onSnapshot(q, (snapshot) => {
      const fetchedBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(fetchedBookings);
      setIsLoading(false);
    }, (error) => { 
      console.error("Error fetching bookings:", error); 
      setIsLoading(false); 
    });
    return () => unsub();
  }, [date, isAuthReady, firebase, isInitializing, isDemo]);

  const handleFindAvailableSlots = async () => {
    setIsFindingSlots(true);
    setSuggestedSlots([]);
    const bookingsInfo = bookings.map(b => `- ${b.start_time} do ${b.end_time}`).join('\n');
    const prompt = `Na osnovu liste postojećih rezervacija za fudbalski teren za datum ${date}, predloži tri slobodna termina od po sat vremena u formatu HH:MM. Radno vreme je od 08:00 do 23:00. Zauzeti termini su:\n${bookingsInfo || 'Nema rezervacija'}\n\nOdgovor formatiraj SAMO kao listu termina razdvojenih zarezom, npr: "14:00, 16:00, 19:00".`;
    const result = await callGemini(prompt);
    
    const times = result.match(/\d{2}:\d{2}/g) || [];
    setSuggestedSlots(times);
    setIsFindingSlots(false);
  };

  const handleGenerateReminder = async (booking: Booking) => {
    setDetailsModal({ isOpen: false, booking: null });
    setGeminiModal({ isOpen: true, content: '', isLoading: true });
    const prompt = `Napiši kratku, prijateljsku i zabavnu poruku na bosanskom jeziku kao podsetnik za fudbalski meč, pogodnu za slanje u WhatsApp grupu. Detalji su: Datum: ${booking.date}, Vreme: ${booking.start_time} - ${booking.end_time}, Ime: ${booking.user_name}.`;
    const result = await callGemini(prompt);
    setGeminiModal(s => ({ ...s, content: result, isLoading: false }));
  };
  
  const handleFindPlayers = async (booking: Booking) => {
    setDetailsModal({ isOpen: false, booking: null });
    setGeminiModal({ isOpen: true, content: '', isLoading: true });
    const prompt = `Napiši kratku, prijateljsku poruku za objavljivanje u grupi (npr. WhatsApp) za traženje dodatnih igrača za fudbal. Detalji termina su: Datum: ${booking.date}, Vreme: ${booking.start_time}. Naglasi da je u pitanju prijateljski meč i da su svi dobrodošli.`;
    const result = await callGemini(prompt);
    setGeminiModal(s => ({ ...s, content: result, isLoading: false }));
  };

  const handleSaveBooking = async (newBooking: NewBooking) => {
      if (isDemo) {
        const bookingWithId: Booking = { ...newBooking, id: `demo-${Date.now()}` };
        setBookings(prev => [...prev, bookingWithId]);
        setBookingModal({isOpen: false, initialData: null});
        return true;
      }
      if (!firebase) {
        console.error("Firebase not initialized. Cannot save booking.");
        return false;
      }
      const { db } = firebase;
      try {
          await addDoc(collection(db, bookingsCollectionPath), newBooking);
          setBookingModal({isOpen: false, initialData: null});
          return true;
      } catch (error) { 
          console.error("Error saving booking:", error);
          return false;
      }
  };
  
  const handleDeleteBooking = async (bookingId: string) => {
    if (isDemo) {
      setBookings(prev => prev.filter(b => b.id !== bookingId));
      return;
    }
    if (!firebase) {
      console.error("Firebase not available for deletion.");
      return;
    }
    try {
      await deleteDoc(doc(firebase.db, bookingsCollectionPath, bookingId));
      console.log(`Booking ${bookingId} deleted successfully.`);
    } catch (error) {
      console.error("Error deleting booking:", error);
    }
  };

  const handleDeleteRequest = (booking: Booking) => {
    setDetailsModal({ isOpen: false, booking: null });
    setConfirmationModal({
      isOpen: true,
      onConfirm: () => {
        handleDeleteBooking(booking.id);
        setConfirmationModal({ isOpen: false, onConfirm: () => {} });
      },
    });
  };

  const handleSelectTimeSlot = (startTime: string) => {
    setBookingModal({ isOpen: true, initialData: { date, startTime } });
    setSuggestedSlots([]);
  };

  return (
    <>
      <GeminiModal {...geminiModal} onClose={() => setGeminiModal({ isOpen: false, content: '', isLoading: false })} />
      <BookingModal isOpen={bookingModal.isOpen} onClose={() => setBookingModal({ isOpen: false, initialData: null })} onSave={handleSaveBooking} initialData={bookingModal.initialData} user={user} existingBookings={bookings}/>
      <BookingDetailsModal isOpen={detailsModal.isOpen} onClose={() => setDetailsModal({ isOpen: false, booking: null })} booking={detailsModal.booking} onGenerateReminder={handleGenerateReminder} onFindPlayers={handleFindPlayers} onDeleteRequest={handleDeleteRequest} />
      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={() => setConfirmationModal({ isOpen: false, onConfirm: () => {} })}
        onConfirm={confirmationModal.onConfirm}
        title="Potvrda brisanja"
        message="Da li ste sigurni da želite da obrišete ovu rezervaciju?"
      />
      
      <div className="bg-slate-100 min-h-screen font-sans text-slate-800">
        <header className="bg-white/80 backdrop-blur-lg shadow-sm sticky top-0 z-40">
          <div className="container mx-auto p-4 flex justify-between items-center">
             <h1 className="text-2xl font-bold text-indigo-800">GoalManager Pro</h1>
             <div className="flex items-center">
                <span className="text-slate-600 mr-4 hidden sm:block">Prijavljeni ste kao: <strong>{user.name}</strong></span>
                <button onClick={onLogout} className="flex items-center bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors"><LogoutIcon /><span className="hidden sm:block">Odjavi se</span></button>
             </div>
          </div>
        </header>
        
        {isDemo && (
            <div className="bg-yellow-400 text-center py-2 px-4 text-yellow-900 font-semibold shadow-md">
                DEMO REŽIM: Podaci se ne čuvaju.
            </div>
        )}

        <main className="container mx-auto p-4 md:p-8">
            <div className="bg-white p-6 rounded-xl shadow-lg min-h-[500px]">
                {isInitializing ? (
                   <div className="text-center p-8"><p className="text-slate-500 animate-pulse text-lg">Inicijalizacija aplikacije...</p></div>
                ) : !firebase && !isDemo ? (
                  <div className="text-center p-8 text-red-800 bg-red-100 rounded-lg">
                    <h2 className="text-xl font-bold mb-2">Greška pri Povezivanju</h2>
                    <p className="text-slate-600">Nije moguće uspostaviti vezu sa servisom za rezervacije. Proverite da li je aplikacija ispravno konfigurisana.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b pb-4">
                        <div className="flex items-center">
                            <CalendarIcon />
                            <input type="date" value={date} onChange={e => setDate(e.target.value)} required className="text-xl font-semibold text-indigo-700 border-0 focus:ring-0 bg-transparent"/>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                            <button 
                              onClick={handleFindAvailableSlots} 
                              disabled={isFindingSlots}
                              className="w-full sm:w-auto bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-600 transition-colors flex items-center justify-center disabled:bg-green-400 disabled:cursor-wait"
                            >
                              <SparklesIcon /> {isFindingSlots ? 'Analiziram...' : 'AI Predlog Termina'}
                            </button>
                        </div>
                    </div>
                    {isLoading ? (
                      <div className="text-center p-8"><p className="text-slate-500 animate-pulse">Učitavanje kalendara...</p></div>
                    ) : (
                      <DayViewCalendar bookings={bookings} onSelectTime={handleSelectTimeSlot} onSelectBooking={(booking) => setDetailsModal({ isOpen: true, booking })} suggestedSlots={suggestedSlots} />
                    )}
                  </>
                )}
            </div>
        </main>
      </div>
    </>
  );
};

export default BookingDashboard;