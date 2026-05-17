// src/pages/Security.jsx
import { useState, useEffect } from 'react';
import { collection, addDoc, query, orderBy, serverTimestamp, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';

function Security() {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [todayRequests, setTodayRequests] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Bekleme listesindeki öğrencileri gerçek zamanlı dinler
  useEffect(() => {
    const q = query(collection(db, 'students'), orderBy('fullName'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentList = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(s => s.isWaiting === true);
        
      setStudents(studentList);
    });

    return () => unsubscribe();
  }, []);

  // Bugünün çıkış çağrılarını gerçek zamanlı dinler
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'dismissal_requests'), (snapshot) => {
      const todayStr = new Date().toLocaleDateString('tr-TR');
      const reqs = [];
      
      snapshot.forEach(doc => {
        const data = doc.data();
        const isToday = data.createdAt ? data.createdAt.toDate().toLocaleDateString('tr-TR') === todayStr : true;
        if (isToday) {
          reqs.push({ id: doc.id, ...data });
        }
      });
      setTodayRequests(reqs);
    });
    
    return () => unsubscribe();
  }, []);

  // Veli geldi çağrısı başlatır
  const handleCallStudent = async (student) => {
    try {
      await addDoc(collection(db, 'dismissal_requests'), {
        studentId: student.id,
        studentName: student.fullName,
        grade: student.grade,
        parentName: student.parentName,
        photoUrl: student.photoUrl,
        status: 'bekliyor',
        createdAt: serverTimestamp(),
        requestedBy: auth.currentUser?.email || 'Güvenlik'
      });
    } catch (error) {
      console.error("Çağrı oluşturulamadı: ", error);
    }
  };

  // Öğrenciyi veliye teslim eder ve süreci kapatır
  const handleDeliverToParent = async (reqId) => {
    try {
      const requestRef = doc(db, 'dismissal_requests', reqId);
      await updateDoc(requestRef, {
        status: 'teslim_edildi',
        deliveredAt: serverTimestamp(),
        deliveredBy: auth.currentUser?.email || 'Güvenlik'
      });
    } catch (error) {
      console.error("Teslimat güncellenemedi: ", error);
    }
  };

  // Arama ve statü filtresi (Teslim edilenleri gizler)
  const filteredStudents = students.filter(s => {
    const matchSearch = s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        s.grade.toLowerCase().includes(searchTerm.toLowerCase());
    
    const request = todayRequests.find(req => req.studentId === s.id);
    const isDelivered = request && request.status === 'teslim_edildi';

    return matchSearch && !isDelivered;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6 relative">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Güvenlik Ekranı</h1>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-md mb-8">
          <input
            type="text"
            placeholder="Öğrenci veya sınıf ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.map((student) => {
            const request = todayRequests.find(req => req.studentId === student.id);
            const status = request ? request.status : null;

            return (
              <div key={student.id} className="bg-white rounded-2xl shadow-md overflow-hidden border flex flex-col transition-all">
                
                {/* Öğrenci Kartı Üst Kısım (Detayları Açar) */}
                <div 
                  className="p-5 flex gap-4 items-center border-b bg-slate-50 cursor-pointer hover:bg-slate-200 transition"
                  onClick={() => setSelectedStudent(student)}
                  title="Detayları görmek için tıklayın"
                >
                  <img src={student.photoUrl} alt={student.fullName} className="w-16 h-16 rounded-full bg-white border shadow-sm" />
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">{student.fullName}</h2>
                    <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded">{student.grade} Sınıfı</span>
                  </div>
                </div>
                
                {/* Öğrenci Kartı Alt Kısım (Aksiyon Butonları) */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="mb-4 text-sm text-gray-600">
                    <p><strong className="text-gray-800">Veli:</strong> {student.parentName}</p>
                  </div>

                  {!status && (
                    <button onClick={() => handleCallStudent(student)} className="w-full py-3 rounded-lg text-white font-semibold bg-blue-600 hover:bg-blue-700 transition-colors">
                      Veli Geldi - Çağır
                    </button>
                  )}

                  {status === 'bekliyor' && (
                    <button disabled className="w-full py-3 rounded-lg text-slate-700 font-semibold bg-yellow-300 cursor-not-allowed animate-pulse">
                      ⏳ Öğretmen Bekleniyor...
                    </button>
                  )}

                  {status === 'yolda' && (
                    <div className="flex flex-col gap-3">
                      <div className="text-center text-orange-600 font-bold animate-pulse bg-orange-50 py-2 rounded-lg border border-orange-200">
                        🏃‍♂️ Öğrenci sınıftan çıktı, yolda...
                      </div>
                      <button onClick={() => handleDeliverToParent(request.id)} className="w-full py-3 rounded-lg text-white font-bold bg-green-500 hover:bg-green-600 shadow-lg transform hover:-translate-y-0.5 transition-all">
                        ✅ Kapıya Geldi - Veliye Teslim Et
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {filteredStudents.length === 0 && students.length > 0 && (
            <div className="col-span-full text-center text-gray-500 py-8 text-lg font-medium">
              Ekranda bekleyen veya aradığınız kriterde öğrenci bulunmuyor. (Teslim edilenler gizlenmiştir).
            </div>
          )}
        </div>
      </div>

      {/* Öğrenci Detay Kartı (Modal) */}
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

export default Security;