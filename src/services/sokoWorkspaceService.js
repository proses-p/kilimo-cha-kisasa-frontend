import api from '../api/axios';

export async function fetchSokoWorkspace(cooperativeId, crop) {
  const response = await api.get(`/cooperatives/${cooperativeId}/soko/workspace`, {
    params: crop ? { crop } : undefined,
  });
  return response.data.data;
}

export async function submitSokoBags(cooperativeId, payload) {
  const response = await api.post(`/cooperatives/${cooperativeId}/soko/workspace/bags`, payload);
  return response.data.data;
}
