import api from '../api/axios';

export async function fetchPublicMarketplaceStats() {
  const response = await api.get('/cooperative-market/stats');
  return response.data.data;
}

export async function fetchMarketplaceListings(params = {}) {
  const response = await api.get('/cooperative-market/listings', { params });
  return response.data.data;
}

export async function fetchBuyerProfile() {
  const response = await api.get('/buyer/profile');
  return response.data.data;
}

export async function registerBuyer(payload) {
  const response = await api.post('/buyer/profile', payload);
  return response.data.data;
}

export async function uploadBuyerDocument(payload) {
  const form = new FormData();
  form.append('document_type', payload.document_type);
  form.append('title', payload.title);
  form.append('document', payload.document);
  const response = await api.post('/buyer/documents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function fetchCooperativeInventory(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/inventory`);
  return response.data.data;
}

export async function contributeHarvest(cooperativeId, payload) {
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) form.append(key, value);
  });
  const response = await api.post(`/cooperatives/${cooperativeId}/contributions`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function fetchContributions(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/contributions`);
  return response.data.data;
}

export async function verifyHarvestContribution(contributionId, payload) {
  const response = await api.patch(`/harvest-contributions/${contributionId}/verification`, payload);
  return response.data.data;
}

export async function createMarketplaceListing(cooperativeId, payload) {
  const response = await api.post(`/cooperatives/${cooperativeId}/marketplace-listings`, payload);
  return response.data.data;
}

export async function submitPurchaseRequest(payload) {
  const response = await api.post('/cooperative-market/purchase-requests', payload);
  return response.data.data;
}

export async function fetchMyPurchaseRequests() {
  const response = await api.get('/cooperative-market/purchase-requests/mine');
  return response.data.data;
}

export async function fetchCooperativePurchaseRequests(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/purchase-requests`);
  return response.data.data;
}

export async function negotiatePurchaseRequest(purchaseId, payload) {
  const response = await api.patch(`/purchase-requests/${purchaseId}/negotiate`, payload);
  return response.data.data;
}

export async function confirmPurchaseRequest(purchaseId) {
  const response = await api.post(`/purchase-requests/${purchaseId}/confirm`);
  return response.data.data;
}

export async function askCooperativeMarketAssistant(payload) {
  const response = await api.post('/cooperative-market/assistant', payload);
  return response.data;
}

export async function fetchBuyerTransactions() {
  const response = await api.get('/cooperative-market/transactions/mine');
  return response.data.data;
}

export async function fetchCooperativeTransactions(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/transactions`);
  return response.data.data;
}

export async function fetchTransactionDetails(transactionId) {
  const response = await api.get(`/marketplace-transactions/${transactionId}`);
  return response.data.data;
}

export async function updateTransactionStatus(transactionId, payload) {
  const response = await api.patch(`/marketplace-transactions/${transactionId}/status`, payload);
  return response.data.data;
}

export async function createLogisticsAssignment(transactionId, payload) {
  const response = await api.post(`/marketplace-transactions/${transactionId}/logistics`, payload);
  return response.data.data;
}

export async function recordTransactionPayment(transactionId, payload) {
  const response = await api.post(`/marketplace-transactions/${transactionId}/payments`, payload);
  return response.data.data;
}

export async function calculateFarmerPayouts(transactionId, payload) {
  const response = await api.post(`/marketplace-transactions/${transactionId}/payouts/calculate`, payload);
  return response.data.data;
}
