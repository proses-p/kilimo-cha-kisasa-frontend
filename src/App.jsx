import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import Login      from './pages/Login';
import Register   from './pages/Register';
import Landing  from './pages/Dashboard/Landing';
import MarketIntelligence from './pages/MarketIntelligence';
import AIAssistant from './pages/AIAssistant';
import Weather from './pages/Weather';
import Farms      from './pages/Farms';
import FarmCreate from './pages/FarmCreate';
import FarmDetail from './pages/FarmDetail';
import Dashboard  from './pages/Dashboard';
import AdminRoutes from './admin/routes/AdminRoutes';
// import AIChat from './components/AI/AIChat';
    
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <div style={{ textAlign: 'center', marginTop: '3rem', color: '#166534' }}>🌾 Inapakia...</div>;
    return user ? children : <Navigate to="/login" />;
};

const AppContent = () => {
    // const { user, loading } = useAuth();

    return (
        <>

            {/* {!loading && user && <AIChat />} */}

            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/soko-na-fursa" element={<MarketIntelligence />} />
                <Route path="/market-intelligence" element={<MarketIntelligence />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />


                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/ai-assistant"
                    element={
                        <ProtectedRoute>
                            <AIAssistant />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/weather"
                    element={
                        <ProtectedRoute>
                            <Weather />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/farms"
                    element={
                        <ProtectedRoute>
                            <Farms />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/farms/create"
                    element={
                        <ProtectedRoute>
                            <FarmCreate />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/farms/:id"
                    element={
                        <ProtectedRoute>
                            <FarmDetail />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin/*"
                    element={
                        <ProtectedRoute>
                            <AdminRoutes />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />
            </Routes>

            
        </>
    );
};

export default function App() {
    return (
        
        <AuthProvider>
            <BrowserRouter>
                <AppContent/>
            </BrowserRouter>
        </AuthProvider>
    );
}