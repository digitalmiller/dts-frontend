// src/pages/Login.jsx
import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate } from 'react-router-dom';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // E-posta içeriğine göre rol tabanlı yönlendirme
      if (user.email.includes('guvenlik')) {
        navigate('/security');
      } else if (user.email.includes('ogretmen')) {
        navigate('/teacher');
      } else if (user.email.includes('yonetim')) {
        navigate('/management');
      } else {
        navigate('/'); 
      }
      
    } catch (err) {
      setError('Giriş başarısız. E-posta veya şifre hatalı.');
      console.error('Login error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-slate-800 mb-8">DTS Giriş</h1>
        
        {error && <div className="bg-red-100 text-red-600 p-3 rounded mb-4 text-center">{error}</div>}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="E-posta"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 outline-none"
            required
          />
          <input
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 outline-none"
            required
          />
          <button
            type="submit"
            className="w-full bg-slate-800 text-white py-3 rounded-lg font-semibold hover:bg-slate-700 transition"
          >
            Sisteme Giriş Yap
          </button>
        </form>
        
        <div className="mt-6 text-sm text-gray-500 text-center">
          Test: guvenlik@test.com / ogretmen@test.com / yonetim@test.com
        </div>
      </div>
    </div>
  );
}

export default Login;