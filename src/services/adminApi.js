import api from '../api/axios';

export const getAdminList = (response) => {
	const data = response?.data?.data;
	return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
};

export const fetchDashboard = () => api.get('/admin/dashboard/stats');
export const fetchControlCenterOverview = () => api.get('/admin/control-center/overview');
export const syncKcpPrices = () => api.post('/admin/control-center/sync-kcp');
export const syncTfcCooperatives = () => api.post('/admin/control-center/sync-tfc');

export const fetchControlCenterUsers = (params) => api.get('/admin/control-center/users', { params });
export const fetchVerifiedCooperatives = () => api.get('/admin/control-center/verified-cooperatives');
export const assignControlCenterUserRole = (id, data) => api.patch(`/admin/control-center/users/${id}/role`, data);
export const setControlCenterUserStatus = (id, data) => api.patch(`/admin/control-center/users/${id}/status`, data);

export const fetchAdminCommunities = () => api.get('/admin/control-center/communities');
export const createAdminCommunity = (data) => api.post('/admin/control-center/communities', data);
export const updateAdminCommunity = (id, data) => api.put(`/admin/control-center/communities/${id}`, data);
export const deleteAdminCommunity = (id) => api.delete(`/admin/control-center/communities/${id}`);
export const fetchAdminModeration = () => api.get('/admin/control-center/moderation');
export const deleteAdminDiscussion = (id) => api.delete(`/admin/control-center/discussions/${id}`);
export const deleteAdminComment = (id) => api.delete(`/admin/control-center/comments/${id}`);

export const fetchAdminExperts = (params) => api.get('/admin/control-center/experts', { params });
export const createAdminExpert = (data) => api.post('/admin/control-center/experts', data);
export const updateAdminExpert = (id, data) => api.put(`/admin/control-center/experts/${id}`, data);
export const deleteAdminExpert = (id) => api.delete(`/admin/control-center/experts/${id}`);

export const fetchAdminPrices = (params) => api.get('/admin/control-center/prices', { params });
export const createAdminPrice = (data) => api.post('/admin/control-center/prices', data);
export const updateAdminPrice = (id, data) => api.put(`/admin/control-center/prices/${id}`, data);
export const fetchAdminTransportRates = () => api.get('/admin/control-center/transport-rates');
export const createAdminTransportRate = (data) => api.post('/admin/control-center/transport-rates', data);
export const updateAdminTransportRate = (id, data) => api.put(`/admin/control-center/transport-rates/${id}`, data);
export const deleteAdminTransportRate = (id) => api.delete(`/admin/control-center/transport-rates/${id}`);

export const fetchUsers = (params) => api.get('/admin/users', { params });
export const fetchUser = (id) => api.get(`/admin/users/${id}`);
export const createUser = (data) => api.post('/admin/users', data);
export const updateUser = (id, data) => api.put(`/admin/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);

export const fetchFarms = (params) => api.get('/admin/farms', { params });
export const createFarm = (data) => api.post('/admin/farms', data);
export const updateFarm = (id, data) => api.put(`/admin/farms/${id}`, data);
export const deleteFarm = (id) => api.delete(`/admin/farms/${id}`);

export const fetchCrops = (params) => api.get('/admin/crops', { params });
export const createCrop = (data) => api.post('/admin/crops', data);
export const updateCrop = (id, data) => api.put(`/admin/crops/${id}`, data);
export const deleteCrop = (id) => api.delete(`/admin/crops/${id}`);

export const fetchFarmingTips = (params) => api.get('/admin/tips', { params });
export const createTip = (data) => api.post('/admin/tips', data);
export const updateTip = (id, data) => api.put(`/admin/tips/${id}`, data);
export const deleteFarmingTip = (id) => api.delete(`/admin/tips/${id}`);

export const fetchAnnouncements = (params) => api.get('/admin/announcements', { params });
export const createAnnouncement = (data) => api.post('/admin/announcements', data);
export const updateAnnouncement = (id, data) => api.put(`/admin/announcements/${id}`, data);
export const deleteAnnouncement = (id) => api.delete(`/admin/announcements/${id}`);

