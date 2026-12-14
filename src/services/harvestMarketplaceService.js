import api from '../api/axios';
import supabase from './supabaseClient';

export async function fetchPublicHarvestListings() {
  if (!supabase) {
    throw new Error('Supabase haijasanidiwa. Weka VITE_SUPABASE_URL na VITE_SUPABASE_ANON_KEY.');
  }

  const pageSize = 1000;
  const listings = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('harvest_listings')
      .select('*')
      .eq('status', 'available')
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(`Imeshindikana kusoma mavuno: ${error.message}`);
    const page = data || [];
    listings.push(...page);
    if (page.length < pageSize) return listings;
  }
}

export async function createHarvestListing(payload) {
  const response = await api.post('/harvest-listings', payload);
  return response.data.data;
}

export async function fetchMyHarvestListings() {
  const response = await api.get('/harvest-listings/mine');
  return response.data?.data?.data || [];
}

export async function deleteHarvestListing(listingId) {
  await api.delete(`/harvest-listings/${listingId}`);
}

export async function uploadHarvestPhoto(file) {
  if (!supabase) {
    throw new Error('Supabase haijasanidiwa. Weka VITE_SUPABASE_URL na VITE_SUPABASE_ANON_KEY.');
  }

  const bucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'harvest-listings';
  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const extension = extensions[file.type];
  if (!extension) throw new Error('Tumia picha ya JPEG, PNG au WebP.');

  const filePath = `harvest/${new Date().toISOString().slice(0, 7).replace('-', '/')}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      upsert: true,
      contentType: file.type,
    });

  if (error) throw new Error(`Imeshindikana kuhifadhi picha kwenye Supabase Storage: ${error.message}`);
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) throw new Error('Supabase Storage haikurudisha kiungo cha picha.');
  return data.publicUrl;
}

export async function createHarvestOrder(payload) {
  const response = await api.post('/harvest-orders', payload);
  return response.data.data;
}

export async function fetchIncomingHarvestOrders() {
  const response = await api.get('/harvest-orders/incoming');
  return response.data?.data?.data || [];
}

export async function fetchMyHarvestOrders() {
  const response = await api.get('/harvest-orders/mine');
  return response.data?.data?.data || [];
}

export async function decideHarvestOrder(orderId, decision) {
  const response = await api.patch(`/harvest-orders/${orderId}/decision`, { decision });
  return response.data.data;
}
