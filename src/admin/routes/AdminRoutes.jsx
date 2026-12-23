import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../layout/AdminLayout';
import AdminDashboard from '../pages/AdminDashboard';
import AdminUsers from '../pages/AdminUsers';
import AdminFarms from '../pages/AdminFarms';
import AdminCrops from '../pages/AdminCrops';
import AdminFarmingTips from '../pages/AdminFarmingTips';
import AdminAnnouncements from '../pages/AdminAnnouncements';
import AdminCooperatives from '../pages/AdminCooperatives';
import AdminBuyerVerification from '../pages/AdminBuyerVerification';
import AdminCommunities from '../pages/AdminCommunities';
import AdminExperts from '../pages/AdminExperts';
import AdminMarketManagement from '../pages/AdminMarketManagement';

export default function AdminRoutes() {
    return (
        <Routes>
            <Route path="*" element={<AdminLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="farms" element={<AdminFarms />} />
                <Route path="crops" element={<AdminCrops />} />
                <Route path="farming-tips" element={<AdminFarmingTips />} />
                <Route path="announcements" element={<AdminAnnouncements />} />
                <Route path="cooperatives" element={<AdminCooperatives />} />
                <Route path="communities" element={<AdminCommunities />} />
                <Route path="experts" element={<AdminExperts />} />
                <Route path="market" element={<AdminMarketManagement />} />
                <Route path="buyers" element={<AdminBuyerVerification />} />
            </Route>
        </Routes>

        
    );
}