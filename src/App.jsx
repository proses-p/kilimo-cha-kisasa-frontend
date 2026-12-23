import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import BrandLeafLoader from './components/BrandLeafLoader';
import Login      from './pages/Login';
import Register   from './pages/Register';
import Landing  from './pages/Dashboard/Landing';
import MarketIntelligence from './pages/MarketIntelligence';
import HarvestMarketplace from './pages/HarvestMarketplace';
import KijiweChaWakulima from './pages/KijiweChaWakulima';
import AIAssistant from './pages/AIAssistant';
import Weather from './pages/Weather';
import Farms      from './pages/Farms';
import FarmCreate from './pages/FarmCreate';
import FarmDetail from './pages/FarmDetail';
import Dashboard  from './pages/Dashboard';
import AdminRoutes from './admin/routes/AdminRoutes';
import SokoLaWakulima from './pages/SokoLaWakulima';
import CooperativeMarketplace from './pages/CooperativeMarketplace';
import VyamaPublic from './pages/VyamaPublic';
import CollectorDashboard from './collector/CollectorDashboard';
// import AIChat from './components/AI/AIChat';
    
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) return <div style={{ textAlign: 'center', marginTop: '3rem', color: '#166534' }}>🌾 Inapakia...</div>;
    return user
        ? children
        : <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
};

const CollectorRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <main style={{ padding: 40 }}><BrandLeafLoader label="Inathibitisha akaunti..." /></main>;
    if (!user) {
        return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
    }
    if (user.role !== 'collector') return <Navigate to="/dashboard" replace />;
    if (!user.is_active) return <Navigate to="/login" replace />;

    return children;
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
                <Route path="/marketplace" element={<HarvestMarketplace />} />
                <Route path="/soko-la-wakulima" element={<SokoLaWakulima />} />
                <Route path="/vyama" element={<VyamaPublic />} />
                <Route path="/kijiwe" element={<KijiweChaWakulima />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                    path="/collector/*"
                    element={
                        <CollectorRoute>
                            <CollectorDashboard />
                        </CollectorRoute>
                    }
                />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/dashboard/marketplace"
                    element={
                        <ProtectedRoute>
                            <HarvestMarketplace dashboardMode />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/dashboard/soko-ushirika"
                    element={
                        <ProtectedRoute>
                            <CooperativeMarketplace />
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