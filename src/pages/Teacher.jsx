// src/pages/Teacher.jsx
import { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';

function Teacher() {
  const [dailyStudents, setDailyStudents] = useState([]); 
  const [todayRequests, setTodayRequests] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  // İlk yüklemede bildirim sesinin çalmasını engellemek için referans
  const isInitialLoad = useRef(true);

  // Yeni çağrı geldiğinde sesli bildirim oynatır
  const playNotificationSound = () => {
    const audio = new Audio('/ring.mp3');
    audio.play().catch(err => console.warn("Ses engellendi:", err));
  };

  // Bekleme sınıfındaki (isWaiting) öğrencileri gerçek zamanlı dinler
  useEffect(() => {
    const q = query(collection(db, 'students'), orderBy('fullName'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentList = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(s => s.isWaiting === true);
        
      setDailyStudents(studentList);
    });

    return () => unsubscribe();
  }, []);

  // Bugünün çıkış çağrılarını dinler ve yeni çağrılarda bildirim verir
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'dismissal_requests'), (snapshot) => {
      const todayStr = new Date().toLocaleDateString('tr-TR');
      const reqs = [];
      let newRequestAdded = false;

      snapshot.forEach(doc => {
        const data = doc.data();
        const isToday = data.createdAt ? data.createdAt.toDate().toLocaleDateString('tr-TR') === todayStr : true;
        if (isToday) {
          reqs.push({ id: doc.id, ...data });
        }
      });

      // İlk yükleme değilse ve yeni 'bekliyor' çağrısı eklendiyse ses çal
      if (!isInitialLoad.current) {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added' && change.doc.data().status === 'bekliyor') {
            newRequestAdded = true;
          }
        });
        if (newRequestAdded) playNotificationSound();
      }
      
      setTodayRequests(reqs);
      isInitialLoad.current = false;
    });
    
    return () => unsubscribe();
  }, []);

  // Öğrenciyi güvenliğe (kapıya) yönlendirir
  const handleSendStudent = async (reqId) => {
    try {
      const requestRef = doc(db, 'dismissal_requests', reqId);
      await updateDoc(requestRef, {
        status: 'yolda',
        sentAt: serverTimestamp(),
        sentBy: auth.currentUser?.email || 'Öğretmen'
      });
    } catch (error) {
      console.error("Yönlendirme hatası:", error);
    }
  };

  // Timestamp formatlayıcı
  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    return timestamp.toDate().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  // Veri Filtreleme ve Gruplama
  const getRequestsByStatus = (status) => todayRequests.filter(r => r.status === status);
  
  const activeRequests = getRequestsByStatus('bekliyor');
  const onWayRequests = getRequestsByStatus('yolda');
  const completedRequests = getRequestsByStatus('teslim_edildi').sort((a, b) => (b.deliveredAt?.toMillis() || 0) - (a.deliveredAt?.toMillis() || 0));

  const readyToLeave = dailyStudents
    .filter(student => activeRequests.some(req => req.studentId === student.id))
    .map(student => ({ ...student, reqId: activeRequests.find(r => r.studentId === student.id).id }));

  const waitingInClass = dailyStudents.filter(student => !todayRequests.some(req => req.studentId === student.id));

  return (
    <div className="min-h-screen bg-slate-50 p-6 relative">
      <div className="max-w-6xl mx-auto">
        
        <h1 className="text-3xl font-bold text-slate-800 mb-8 border-b pb-4 flex justify-between items-end">
          <span>Nöbetçi Öğretmen Paneli</span>
          <span className="text-lg font-normal text-slate-500 bg-white px-4 py-1 rounded-full shadow-sm border">
            Sınıf Mevcudu: {waitingInClass.length + readyToLeave.length}
          </span>
        </h1>
        
        {/* --- VELİSİ GELENLER (Güvenlik Çağrısı) --- */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-red-600 mb-4 flex items-center gap-2">
            🚨 Velisi Gelenler <span className="bg-red-100 text-red-700 text-sm px-3 py-1 rounded-full">{readyToLeave.length}</span>
          </h2>
          
          {readyToLeave.length === 0 ? (
            <div className="bg-white p-6 rounded-xl border-2 border-dashed border-gray-300 text-center text-gray-500">
              Şu an velisi gelip bekleyen öğrenci yok.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {readyToLeave.map((student) => (
                <div key={student.id} className="bg-white rounded-2xl shadow-xl overflow-hidden border-t-4 border-red-500 relative">
                  
                  <div 
                    className="p-6 flex gap-4 items-center bg-red-50 cursor-pointer hover:bg-red-100 transition"
                    onClick={() => setSelectedStudent(student)}
                    title="Detayları görmek için tıklayın"
                  >
                    <img src={student.photoUrl} alt="Öğrenci" className="w-16 h-16 rounded-full bg-white border-2 border-red-200 shadow-sm" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{student.fullName}</h3>
                      <p className="text-xs font-bold text-gray-600">Veli: {student.parentName} bekliyor.</p>
                    </div>
                  </div>

                  <div className="p-4 bg-white border-t">
                    <button
                      onClick={() => handleSendStudent(student.reqId)}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl text-md font-bold transition-all shadow-md"
                    >
                      ✓ Güvenliğe Yönlendir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* --- YOLDA OLANLAR (Güvenliğe Yönlendirilenler) --- */}
        {onWayRequests.length > 0 && (
          <div className="mb-8 p-4 bg-orange-50 border border-orange-200 rounded-xl">
            <h2 className="text-lg font-bold text-orange-700 mb-3">🚶‍♂️ Yolda (Güvenliğe Gidenler)</h2>
            <div className="flex flex-wrap gap-3">
              {onWayRequests.map(req => (
                <div key={req.id} className="bg-white px-4 py-2 rounded-lg shadow-sm border border-orange-200 flex items-center gap-2 text-sm font-semibold text-orange-800 animate-pulse">
                  {req.studentName} <span className="text-xs font-normal text-orange-600">({formatTime(req.sentAt)}'da çıktı)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- SINIFTA BEKLEYENLER (Henüz çağrılmayanlar) --- */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-slate-700 mb-4 flex items-center gap-2">
            ⏳ Sınıfta Bekleyenler <span className="bg-slate-200 text-slate-700 text-sm px-3 py-1 rounded-full">{waitingInClass.length}</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {waitingInClass.map((student) => (
              <div 
                key={student.id} 
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex items-center gap-3 cursor-pointer hover:bg-slate-100 transition hover:shadow-md"
                onClick={() => setSelectedStudent(student)}
                title="Detayları görmek için tıklayın"
              >
                <img src={student.photoUrl} alt="Öğrenci" className="w-10 h-10 rounded-full bg-slate-100 grayscale-[30%]" />
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{student.fullName}</h4>
                  <p className="text-xs text-slate-500">{student.grade}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* --- TESLİM EDİLENLER TABLOSU --- */}
        <div>
          <h2 className="text-xl font-bold text-green-700 mb-4 flex items-center gap-2">
            ✅ Bugün Veliye Teslim Edilenler <span className="bg-green-100 text-green-800 text-sm px-3 py-1 rounded-full">{completedRequests.length}</span>
          </h2>
          {completedRequests.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-green-50 text-green-800">
                    <th className="p-3 border-b font-semibold">Öğrenci Adı</th>
                    <th className="p-3 border-b font-semibold">Veli</th>
                    <th className="p-3 border-b font-semibold">Sınıftan Çıkış</th>
                    <th className="p-3 border-b font-semibold">Teslim Saati</th>
                  </tr>
                </thead>
                <tbody>
                  {completedRequests.map(req => (
                    <tr key={req.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="p-3 font-bold text-slate-700">{req.studentName}</td>
                      <td className="p-3 text-slate-600">{req.parentName}</td>
                      <td className="p-3 text-slate-500">{formatTime(req.sentAt)}</td>
                      <td className="p-3 text-green-600 font-bold">{formatTime(req.deliveredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* --- ÖĞRENCİ DETAY KARTI (Modal) --- */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-900 bg-opacity-60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden relative transform transition-all">
            
            <button
              onClick={() => setSelectedStudent(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 bg-white hover:bg-gray-100 rounded-full p-2 transition-colors z-10 shadow-sm"
            >
              ✕
            </button>
            
            <div className="bg-gradient-to-br from-blue-100 to-blue-50 pt-10 pb-6 flex justify-center border-b border-blue-100">
              <img 
                src={selectedStudent.photoUrl} 
                alt={selectedStudent.fullName} 
                className="w-32 h-32 rounded-full border-4 border-white shadow-lg bg-white object-cover" 
              />
            </div>
            
            <div className="p-8">
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">{selectedStudent.fullName}</h2>
              <div className="text-center mb-8">
                <span className="bg-blue-100 text-blue-800 text-sm font-bold px-4 py-1.5 rounded-full">{selectedStudent.grade} Sınıfı</span>
              </div>
              
              <div className="space-y-4 text-sm bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex flex-col border-b border-gray-200 pb-3">
                  <span className="text-gray-500 font-medium text-xs uppercase tracking-wider mb-1">Sınıf Öğretmeni</span>
                  <span className="font-bold text-gray-800">{selectedStudent.classTeacherName || 'Belirtilmemiş'}</span>
                </div>
                
                <div className="flex flex-col border-b border-gray-200 pb-3">
                  <span className="text-gray-500 font-medium text-xs uppercase tracking-wider mb-1">Veli Adı Soyadı</span>
                  <span className="font-bold text-gray-800">{selectedStudent.parentName}</span>
                </div>
                
                <div className="flex flex-col">
                  <span className="text-gray-500 font-medium text-xs uppercase tracking-wider mb-1">İletişim Numarası</span>
                  <a href={`tel:${selectedStudent.parentPhone}`} className="font-bold text-blue-600 hover:text-blue-800 transition">
                    {selectedStudent.parentPhone || 'Belirtilmemiş'}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Teacher;