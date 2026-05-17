// src/pages/History.jsx
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';

function History() {
  const [logs, setLogs] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const navigate = useNavigate();

  // Tamamlanmış (teslim edilmiş) işlemleri gerçek zamanlı dinler
  useEffect(() => {
    const q = query(
      collection(db, 'dismissal_requests'),
      where('status', '==', 'teslim_edildi')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedLogs = [];
      snapshot.forEach((doc) => {
        fetchedLogs.push({ id: doc.id, ...doc.data() });
      });
      
      // En son teslim edilen en üstte olacak şekilde sırala
      fetchedLogs.sort((a, b) => b.deliveredAt?.toMillis() - a.deliveredAt?.toMillis());
      setLogs(fetchedLogs);
    });

    return () => unsubscribe();
  }, []);

  // Tarih ve saat formatlayıcıları
  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    return timestamp.toDate().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '-';
    return timestamp.toDate().toLocaleDateString('tr-TR');
  };

  // Seçili gün filtresi için kontrol
  const isSameDay = (timestamp, dateString) => {
    if (!timestamp || !dateString) return false;
    const logDate = timestamp.toDate().toISOString().split('T')[0];
    return logDate === dateString;
  };

  const filteredLogs = selectedDate 
    ? logs.filter(log => isSameDay(log.deliveredAt || log.createdAt, selectedDate))
    : logs;

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        
        {/* Başlık, Geri Dön Butonu ve Filtreleme */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/')} 
              className="bg-white hover:bg-gray-200 text-gray-700 w-10 h-10 rounded-full flex items-center justify-center shadow transition border"
              title="Ana Ekrana Dön"
            >
              🔙
            </button>
            <h1 className="text-3xl font-bold text-gray-800">Çıkış İşlemleri Geçmişi</h1>
          </div>
          
          <div className="flex items-center gap-3 bg-white p-2 rounded-lg shadow-sm border">
            <label htmlFor="dateFilter" className="text-sm font-semibold text-gray-600">Tarih Filtresi:</label>
            <input 
              id="dateFilter"
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border-gray-300 rounded px-2 py-1 outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button 
              onClick={() => setSelectedDate('')}
              className="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded transition"
            >
              Tümünü Göster
            </button>
          </div>
        </div>
        
        {/* Log Kayıtları Tablosu */}
        <div className="bg-white rounded-xl shadow-md overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="p-4 border-b">Tarih</th>
                <th className="p-4 border-b">Öğrenci Adı</th>
                <th className="p-4 border-b">Sınıf</th>
                <th className="p-4 border-b text-center">Çağrı Saati<br/><span className="text-xs text-gray-300 font-normal">(Güvenlik)</span></th>
                <th className="p-4 border-b text-center">Yönlendirme<br/><span className="text-xs text-gray-300 font-normal">(Öğretmen)</span></th>
                <th className="p-4 border-b text-center text-green-300">Teslim Saati<br/><span className="text-xs text-green-100 font-normal">(Güvenlik)</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-gray-500 font-medium">
                    {selectedDate ? "Bu tarihe ait teslim edilmiş kayıt bulunamadı." : "Henüz geçmiş kayıt bulunmuyor."}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 border-b last:border-0 transition-colors">
                    <td className="p-4 font-semibold text-gray-700">{formatDate(log.createdAt)}</td>
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{log.studentName}</div>
                      <div className="text-xs text-gray-500">Veli: {log.parentName}</div>
                    </td>
                    <td className="p-4 font-semibold text-blue-600 bg-blue-50/30">{log.grade}</td>
                    <td className="p-4 text-center text-gray-600 font-mono">{formatTime(log.createdAt)}</td>
                    <td className="p-4 text-center text-orange-600 font-mono font-medium">{formatTime(log.sentAt)}</td>
                    <td className="p-4 text-center text-green-600 font-mono font-bold">{formatTime(log.deliveredAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}

export default History;