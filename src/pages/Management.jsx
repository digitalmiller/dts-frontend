// src/pages/Management.jsx
import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

function Management() {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Yeni Öğrenci Ekleme State'leri
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '', grade: '', classTeacherName: '', parentName: '', parentPhone: ''
  });

  // Detay/Düzenleme Modal State'leri
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});

  // Tüm öğrencileri gerçek zamanlı dinler
  useEffect(() => {
    const q = query(collection(db, 'students'), orderBy('fullName'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStudents(studentList);
      
      // Modal açıksa ve veritabanı güncellendiyse modal içeriğini de yenile
      if (selectedStudent) {
        const updatedStudent = studentList.find(s => s.id === selectedStudent.id);
        if (updatedStudent) setSelectedStudent(updatedStudent);
      }
    });
    
    return () => unsubscribe();
  }, [selectedStudent]);

  // Öğrenciyi bekleme sınıfına ekler/çıkarır (isWaiting)
  const toggleWaitingStatus = async (studentId, currentStatus) => {
    try {
      const studentRef = doc(db, 'students', studentId);
      await updateDoc(studentRef, { isWaiting: !currentStatus });
    } catch (error) {
      console.error("Durum güncellenirken hata:", error);
    }
  };

  // Sisteme yeni öğrenci kaydı oluşturur
  const handleAddStudent = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // İsme göre benzersiz avatar URL'si oluşturur
      const seed = formData.fullName.replace(/\s+/g, '');
      const photoUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

      await addDoc(collection(db, 'students'), {
        ...formData,
        photoUrl: photoUrl,
        isWaiting: false // Yeni kayıt varsayılan olarak bekleme sınıfında değildir
      });
      
      setFormData({ fullName: '', grade: '', classTeacherName: '', parentName: '', parentPhone: '' });
      setShowAddForm(false);
    } catch (error) {
      console.error("Öğrenci eklenirken hata:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Öğrenci kaydını veritabanından kalıcı olarak siler
  const handleDeleteStudent = async (studentId) => {
    const confirmDelete = window.confirm("Bu öğrenciyi okul sisteminden tamamen silmek istediğinize emin misiniz? Bu işlem geri alınamaz.");
    if (confirmDelete) {
      try {
        await deleteDoc(doc(db, 'students', studentId));
        setSelectedStudent(null);
      } catch (error) {
        console.error("Öğrenci silinirken hata:", error);
        alert("Silme işlemi başarısız oldu.");
      }
    }
  };

  // Mevcut öğrencinin bilgilerini günceller
  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    try {
      const studentRef = doc(db, 'students', selectedStudent.id);
      await updateDoc(studentRef, editFormData);
      setIsEditing(false);
    } catch (error) {
      console.error("Güncelleme hatası:", error);
      alert("Bilgiler güncellenemedi.");
    }
  };

  const openStudentDetail = (student) => {
    setSelectedStudent(student);
    setEditFormData(student);
    setIsEditing(false);
  };

  const handleAddChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleEditChange = (e) => setEditFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  // Arama filtresi
  const filteredStudents = students.filter(s =>
    s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.grade.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const waitingCount = students.filter(s => s.isWaiting).length;

  return (
    <div className="min-h-screen bg-gray-100 p-6 relative">
      <div className="max-w-5xl mx-auto">
        
        {/* Sayfa Başlığı ve Yeni Kayıt Butonu */}
        <div className="flex justify-between items-end mb-6 border-b pb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Öğrenci Yönetim Paneli</h1>
            <p className="text-gray-600">Okul mevcudunu ve bekleme sınıfı listesini yönetin.</p>
          </div>
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className={`px-5 py-2.5 rounded-lg font-bold text-white transition-colors shadow-sm ${showAddForm ? 'bg-slate-500 hover:bg-slate-600' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {showAddForm ? '✕ İptal Et' : '➕ Yeni Öğrenci Kaydet'}
          </button>
        </div>

        {/* Yeni Kayıt Formu */}
        {showAddForm && (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-blue-100 mb-8 transform transition-all">
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Yeni Öğrenci Bilgileri</h2>
            <form onSubmit={handleAddStudent} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Öğrenci Adı Soyadı</label>
                <input required type="text" name="fullName" value={formData.fullName} onChange={handleAddChange} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Sınıfı</label>
                <input required type="text" name="grade" value={formData.grade} onChange={handleAddChange} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Sınıf Öğretmeni</label>
                <input required type="text" name="classTeacherName" value={formData.classTeacherName} onChange={handleAddChange} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Veli Adı Soyadı</label>
                <input required type="text" name="parentName" value={formData.parentName} onChange={handleAddChange} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Veli Telefonu</label>
                <input required type="text" name="parentPhone" value={formData.parentPhone} onChange={handleAddChange} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={isSubmitting} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-2.5 rounded shadow transition-colors">
                  {isSubmitting ? 'Kaydediliyor...' : '✓ Sisteme Ekle'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Arama ve İstatistik Çubuğu */}
        <div className="bg-white p-6 rounded-xl shadow-md mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="w-full md:w-2/3">
            <input
              type="text"
              placeholder="Ad, Soyad veya Sınıf ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="w-full md:w-1/3 text-center md:text-right">
            <span className="bg-blue-100 text-blue-800 font-bold px-4 py-3 rounded-lg block border border-blue-200">
              Bekleme Sınıfı Mevcudu: {waitingCount}
            </span>
          </div>
        </div>

        {/* Ana Öğrenci Tablosu */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="p-4 border-b">Öğrenci Adı</th>
                <th className="p-4 border-b">Sınıf Bilgileri</th>
                <th className="p-4 border-b">Veli İletişim</th>
                <th className="p-4 border-b text-center">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => (
                <tr key={student.id} className={`border-b last:border-0 hover:bg-gray-50 transition ${student.isWaiting ? 'bg-blue-50/50' : ''}`}>
                  <td 
                    className="p-4 font-bold text-gray-800 flex items-center gap-3 cursor-pointer hover:text-blue-600"
                    onClick={() => openStudentDetail(student)}
                    title="Detayları görmek için tıklayın"
                  >
                    <img src={student.photoUrl} alt="avatar" className="w-10 h-10 rounded-full bg-white border shadow-sm" />
                    {student.fullName}
                  </td>
                  <td className="p-4 text-gray-600 font-medium">
                    {student.grade} <br/>
                    <span className="text-xs text-gray-400 font-normal">Öğrt: {student.classTeacherName || '-'}</span>
                  </td>
                  <td className="p-4 text-gray-600 text-sm">
                    <span className="font-semibold">{student.parentName}</span> <br/> 
                    <span className="text-gray-500">{student.parentPhone}</span>
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => toggleWaitingStatus(student.id, student.isWaiting)}
                      className={`px-4 py-2 rounded-lg font-bold text-sm w-36 transition-all shadow-sm ${
                        student.isWaiting 
                        ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
                        : 'bg-green-500 text-white hover:bg-green-600'
                      }`}
                    >
                      {student.isWaiting ? '➖ Listeden Çıkar' : '➕ Beklemeye Ekle'}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-500">Kayıtlı öğrenci bulunamadı.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detay ve Düzenleme Modalı */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-900 bg-opacity-60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden relative">
            
            <button onClick={() => setSelectedStudent(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 bg-white hover:bg-gray-100 rounded-full p-2 transition-colors z-10 shadow-sm">
              ✕
            </button>
            
            <div className="bg-gradient-to-br from-slate-100 to-slate-50 pt-8 pb-4 flex justify-center border-b border-gray-200">
              <img src={selectedStudent.photoUrl} alt="avatar" className="w-28 h-28 rounded-full border-4 border-white shadow-md bg-white object-cover" />
            </div>
            
            <div className="p-6">
              {!isEditing ? (
                // Görüntüleme Modu
                <>
                  <h2 className="text-2xl font-bold text-center text-gray-800 mb-1">{selectedStudent.fullName}</h2>
                  <div className="text-center mb-6">
                    <span className="bg-blue-100 text-blue-800 text-sm font-bold px-3 py-1 rounded-full">{selectedStudent.grade} Sınıfı</span>
                  </div>
                  
                  <div className="space-y-3 text-sm bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-gray-500 font-medium">Sınıf Öğretmeni:</span>
                      <span className="font-bold text-gray-800">{selectedStudent.classTeacherName || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-gray-500 font-medium">Veli Adı:</span>
                      <span className="font-bold text-gray-800">{selectedStudent.parentName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-medium">Veli Telefonu:</span>
                      <span className="font-bold text-gray-800">{selectedStudent.parentPhone}</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setIsEditing(true)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-lg font-semibold transition-colors">
                      ✏️ Düzenle
                    </button>
                    <button onClick={() => handleDeleteStudent(selectedStudent.id)} className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 py-2.5 rounded-lg font-semibold transition-colors border border-red-200">
                      🗑️ Sil
                    </button>
                  </div>
                </>
              ) : (
                // Düzenleme Modu
                <form onSubmit={handleUpdateStudent} className="flex flex-col gap-3">
                  <h3 className="text-lg font-bold text-gray-800 mb-2 border-b pb-2">Bilgileri Güncelle</h3>
                  
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Öğrenci Adı</label>
                    <input type="text" name="fullName" value={editFormData.fullName} onChange={handleEditChange} className="w-full border px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400 text-sm" required />
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 font-semibold block mb-1">Sınıf</label>
                      <input type="text" name="grade" value={editFormData.grade} onChange={handleEditChange} className="w-full border px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400 text-sm" required />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 font-semibold block mb-1">Sınıf Öğretmeni</label>
                      <input type="text" name="classTeacherName" value={editFormData.classTeacherName} onChange={handleEditChange} className="w-full border px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400 text-sm" required />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Veli Adı</label>
                    <input type="text" name="parentName" value={editFormData.parentName} onChange={handleEditChange} className="w-full border px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400 text-sm" required />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Veli Telefonu</label>
                    <input type="text" name="parentPhone" value={editFormData.parentPhone} onChange={handleEditChange} className="w-full border px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400 text-sm" required />
                  </div>
                  
                  <div className="flex gap-3 mt-4">
                    <button type="submit" className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-lg font-semibold transition-colors">
                      ✓ Kaydet
                    </button>
                    <button type="button" onClick={() => setIsEditing(false)} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-semibold transition-colors">
                      İptal
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Management;