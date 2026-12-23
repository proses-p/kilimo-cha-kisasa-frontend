import api from '../api/axios';
import supabase from './supabaseClient';

export async function fetchKijiwePosts(channel, isPremium = false) {
  const endpoint = channel === 'kona_ya_bwana_shamba' && isPremium
    ? '/kijiwe/premium/posts'
    : '/kijiwe/posts';
  const response = await api.get(endpoint, {
    params: channel && endpoint === '/kijiwe/posts' ? { channel } : undefined,
  });
  return {
    posts: response.data?.data || [],
    feature: response.data?.feature || { is_enabled: false, monthly_price_tzs: 2000 },
  };
}

export async function fetchKijiweCommunities() {
  const response = await api.get('/kijiwe/communities');
  return response.data?.data || [];
}

export async function fetchKijiweCommunityPosts(communityId) {
  const response = await api.get(`/kijiwe/communities/${communityId}/posts`);
  return {
    posts: response.data?.data || [],
    feature: response.data?.feature || { is_enabled: false, monthly_price_tzs: 2000 },
  };
}

export async function joinKijiweCommunity(communityId) {
  const response = await api.post(`/kijiwe/communities/${communityId}/join`);
  return response.data?.data;
}

export async function fetchKijiweExperts() {
  const response = await api.get('/kijiwe/experts');
  return response.data?.data || [];
}

export async function createKijiwePost(payload) {
  const response = await api.post('/kijiwe/posts', payload);
  return response.data.data;
}

export async function replyToKijiwePost(postId, content) {
  const response = await api.post(`/kijiwe/posts/${postId}/replies`, { content });
  return response.data.data;
}

export async function toggleKijiwePostLike(postId) {
  const response = await api.post(`/kijiwe/posts/${postId}/like`);
  return response.data.data;
}

export async function bookAgronomistConsultation(payload) {
  const response = await api.post('/kijiwe/consultations', payload);
  return response.data;
}

export async function uploadKijiwePhoto(file) {
  if (!supabase) {
    throw new Error('Huduma ya kupakia picha haijawekwa. Jaribu tena baadaye.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Picha isizidi 5MB.');
  }

  const extensionByType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const extension = extensionByType[file.type];
  if (!extension) {
    throw new Error('Tumia picha ya JPEG, PNG au WebP.');
  }

  const path = `forum/${new Date().toISOString().slice(0, 7).replace('-', '/')}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from('kijiwe-posts')
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) {
    throw new Error(`Imeshindikana kupakia picha: ${error.message}`);
  }

  const { data } = supabase.storage.from('kijiwe-posts').getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new Error('Imeshindikana kupata kiungo cha picha iliyopakiwa.');
  }
  return data.publicUrl;
}
