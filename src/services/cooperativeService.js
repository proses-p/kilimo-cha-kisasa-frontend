import api from '../api/axios';

export async function fetchCooperatives(params = {}) {
  const response = await api.get('/cooperatives', { params });
  return response.data.data;
}

export async function fetchCooperative(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}`);
  return response.data.data;
}


export async function fetchMyCooperatives(cooperativeId) {
  const response = await api.get('/cooperatives/mine/list', {
    params: cooperativeId ? { cooperative_id: cooperativeId } : undefined,
  });
  return response.data.data;
}

export async function requestCooperativeMembership(cooperativeId, ruleVersionId) {
  const response = await api.post(`/cooperatives/${cooperativeId}/membership`, {
    rule_version_id: ruleVersionId,
  });
  return response.data.data;
}

export async function leaveCooperativeMembership(membershipId) {
  const response = await api.patch(`/cooperative-memberships/${membershipId}/leave`);
  return response.data.data;
}

export async function fetchCooperativeMembers(cooperativeId) {
  const response = await api.get(`/cooperatives/${cooperativeId}/members`);
  return response.data.data;
}

export async function decideCooperativeMembership(cooperativeId, membershipId, payload) {
  const response = await api.patch(
    `/cooperatives/${cooperativeId}/memberships/${membershipId}/decision`,
    payload,
  );
  return response.data.data;
}

export async function appointCooperativeOfficial(cooperativeId, payload) {
  const response = await api.post(`/cooperatives/${cooperativeId}/officials`, payload);
  return response.data.data;
}

export async function createCooperativeRule(cooperativeId, payload) {
  const response = await api.post(`/cooperatives/${cooperativeId}/rules`, payload);
  return response.data.data;
}

export async function uploadCooperativeDocument(cooperativeId, payload) {
  const form = new FormData();
  form.append('document_type', payload.document_type);
  form.append('title', payload.title);
  form.append('document', payload.document);
  const response = await api.post(`/cooperatives/${cooperativeId}/documents`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}
