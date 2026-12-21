import api from '../api/axios';

export async function fetchSokoWorkspace(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/soko/workspace`);
  return response.data.data;
}

export async function submitSokoBags(cooperativeId, payload) {
  const response = await api.post(`/cooperatives/${cooperativeId}/soko/workspace/bags`, payload);
  return response.data.data;
}
