// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';

// Sayfa Bileşenleri
import Login from './pages/Login';
import Security from './pages/Security';
import Teacher from './pages/Teacher';
import History from './pages/History';
import Management from './pages/Management';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Firebase oturum dinleyicisi
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    signOut(auth);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>;

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        
        {/* Navigasyon (Sadece giriş yapmış kullanıcılar görebilir) */}
        {user && (
          <nav className="bg-slate-800 p-4 text-white flex justify-between items-center shadow-md">
            <Link to="/" className="font-bold text-xl hover:text-blue-300 transition">DTS After School</Link>
            
            <div className="flex gap-4 items-center">
              <Link to="/" className="text-sm text-blue-300 hover:text-white transition mr-2 font-semibold">
                Ana Ekran
              </Link>

              {/* Yetki Kontrolü: Sadece yöneticiler görebilir */}
              {user.email.includes('yonetim') && (
                <Link to="/management" className="text-sm text-yellow-400 hover:text-yellow-300 transition mr-2 font-semibold">
                  Yönetim Paneli
                </Link>
              )}
              
              <Link to="/history" className="text-sm text-slate-300 hover:text-white transition mr-4">
                Log Kayıtları
              </Link>
              
              <span className="text-sm text-slate-300 hidden md:inline">{user.email}</span>
              <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm transition">
                Çıkış
              </button>
            </div>
          </nav>
        )}

        {/* Rol Bazlı Rota (Route) Yönetimi */}
        <Routes>
          <Route path="/" element={
            !user ? <Login /> : 
            <Navigate to={
              user.email.includes('guvenlik') ? "/security" : 
              user.email.includes('yonetim') ? "/management" : 
              "/teacher"
            } />
          } />
          
          <Route path="/security" element={user && user.email.includes('guvenlik') ? <Security /> : <Navigate to="/" />} />
          <Route path="/teacher" element={user && user.email.includes('ogretmen') ? <Teacher /> : <Navigate to="/" />} />
          <Route path="/history" element={user ? <History /> : <Navigate to="/" />} />
          <Route path="/management" element={user && user.email.includes('yonetim') ? <Management /> : <Navigate to="/" />} />
        </Routes>

      </div>
    </Router>
  );
}

export default App;